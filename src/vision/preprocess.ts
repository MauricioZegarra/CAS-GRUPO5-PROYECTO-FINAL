// Image clean-up before reading a medicine box with the camera (RF-12). Plain arrays in and out: no browser needed to test it.

export interface Picture { data: Uint8ClampedArray; width: number; height: number } // RGBA, like ImageData

/** Perceived brightness (Rec. 601), transparent pixels on white. */
export function toGray({ data, width, height }: Picture): Uint8ClampedArray {
  const out = new Uint8ClampedArray(width * height);
  for (let i = 0, p = 0; p < out.length; i += 4, p++) {
    const alpha = data[i + 3] / 255;
    out[p] = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) * alpha + 255 * (1 - alpha);
  }
  return out;
}

/** Spreads the brightness between the 1 % darkest and the 1 % lightest pixels: recovers pale print and dim photos. */
export function stretch(gray: Uint8ClampedArray): Uint8ClampedArray {
  const histogram = new Uint32Array(256);
  for (const v of gray) histogram[v]++;
  const cut = gray.length * 0.01;
  const edge = (values: number[]) => {
    let seen = 0;
    return values.find((v) => (seen += histogram[v]) > cut) ?? values[0];
  };
  const scale = Array.from({ length: 256 }, (_, i) => i);
  const low = edge(scale), high = edge([...scale].reverse());
  return high - low < 10 ? gray : gray.map((v) => ((v - low) * 255) / (high - low));
}

/** Side of the picture given to the reader. Small print needs enlarging; a huge photo only makes it slow. */
export const TARGET_SIDE = 1800;
export const scaleFor = (width: number, height: number) => Math.min(3, TARGET_SIDE / Math.max(width, height));

/** Bilinear resize of a gray picture. */
export function resize(gray: Uint8ClampedArray, width: number, height: number, scale: number) {
  const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
  const out = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const sy = Math.min(height - 1, Math.max(0, (y + 0.5) / scale - 0.5)), y0 = Math.floor(sy), y1 = Math.min(height - 1, y0 + 1), fy = sy - y0;
    for (let x = 0; x < w; x++) {
      const sx = Math.min(width - 1, Math.max(0, (x + 0.5) / scale - 0.5)), x0 = Math.floor(sx), x1 = Math.min(width - 1, x0 + 1), fx = sx - x0;
      const top = gray[y0 * width + x0] * (1 - fx) + gray[y0 * width + x1] * fx;
      const bottom = gray[y1 * width + x0] * (1 - fx) + gray[y1 * width + x1] * fx;
      out[y * w + x] = top * (1 - fy) + bottom * fy;
    }
  }
  return { data: out, width: w, height: h };
}

/** Gray, resized and with full contrast, as RGBA again. */
export function prepare(picture: Picture): Picture {
  const { data, width, height } = resize(toGray(picture), picture.width, picture.height, scaleFor(picture.width, picture.height));
  const gray = stretch(data);
  const rgba = new Uint8ClampedArray(gray.length * 4);
  for (let i = 0; i < gray.length; i++) rgba.set([gray[i], gray[i], gray[i], 255], i * 4);
  return { data: rgba, width, height };
}

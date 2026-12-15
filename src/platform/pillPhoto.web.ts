import type { ImageSourcePropType } from "react-native";

/** Official picture of a pill, both faces side by side. A file of this same site. */
export const pillPhoto = (id: string): ImageSourcePropType => ({ uri: `/pills/${id}.webp` });

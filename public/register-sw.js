// Offline use: registered only in the production build, where scripts/build-pwa.mjs creates sw.js
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    fetch("/sw.js", { method: "HEAD" }).then((res) => {
      if (res.ok && (res.headers.get("content-type") || "").includes("javascript")) navigator.serviceWorker.register("/sw.js");
    }).catch(() => { /* without internet the worker is already installed */ });
  });
}

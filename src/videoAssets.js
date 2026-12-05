const createVideoAsset = (id, filename, sectionId, color) =>
  Object.freeze({
    id,
    filename,
    src: `/videos/${filename}`,
    sectionId,
    loop: false,
    preload: "metadata",
    color,
  });

export const videoScenes = Object.freeze([
  createVideoAsset("pour", "coffee-pouring.mp4", "home", "#3b2418"),
  createVideoAsset("latte-art", "latte-art.mp4", "craft", "#38251b"),
]);

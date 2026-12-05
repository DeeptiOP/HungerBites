import * as THREE from "three";

function waitForVideoEvent(video, successEvent, timeoutMs) {
  return new Promise((resolve) => {
    const finish = (result) => {
      window.clearTimeout(timer);
      video.removeEventListener(successEvent, onSuccess);
      video.removeEventListener("error", onError);
      resolve(result);
    };
    const onSuccess = () => finish({ ok: true });
    const onError = () =>
      finish({
        ok: false,
        error: video.error
          ? `MediaError ${video.error.code}: ${video.error.message || "decode failed"}`
          : "The browser could not load or decode this video.",
      });
    const timer = window.setTimeout(
      () => finish({ ok: false, error: `${successEvent} timed out.` }),
      timeoutMs,
    );

    video.addEventListener(successEvent, onSuccess, { once: true });
    video.addEventListener("error", onError, { once: true });
  });
}

export async function inspectVideoAsset(asset) {
  const report = {
    filename: asset.filename,
    src: asset.src,
    fileExists: false,
    httpStatus: null,
    mimeType: null,
    metadataLoaded: false,
    width: null,
    height: null,
    duration: null,
    readyState: 0,
    decoded: false,
    seekSuccess: false,
    seekError: null,
    videoTextureInitialized: false,
    error: null,
  };
  let response;

  try {
    response = await fetch(asset.src, { method: "HEAD", cache: "no-store" });
    report.httpStatus = response.status;
    report.mimeType = response.headers.get("content-type");
  } catch (error) {
    report.error = `Request failed: ${error.message}`;
    return report;
  }

  report.fileExists =
    response.ok &&
    Boolean(report.mimeType?.toLowerCase().startsWith("video/mp4"));
  if (!response.ok) {
    report.error = `HTTP ${response.status} for ${asset.filename}`;
    return report;
  }
  if (!report.fileExists) {
    report.error = `HTTP ${response.status} returned ${report.mimeType || "no MIME type"} instead of video/mp4; the file may be missing or routed to the app shell.`;
    return report;
  }

  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.loop = false;
  video.style.cssText =
    "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;";
  document.body.append(video);

  let texture;
  try {
    const metadata = waitForVideoEvent(video, "loadedmetadata", 10000);
    video.src = asset.src;
    video.load();
    const metadataResult = await metadata;
    if (!metadataResult.ok) {
      report.error = metadataResult.error;
      return report;
    }

    report.metadataLoaded = true;
    report.width = video.videoWidth;
    report.height = video.videoHeight;
    report.duration = Number.isFinite(video.duration) ? video.duration : null;

    const data = waitForVideoEvent(video, "loadeddata", 10000);
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      const dataResult = await data;
      if (!dataResult.ok) {
        report.error = dataResult.error;
        return report;
      }
    }

    report.readyState = video.readyState;
    report.decoded = video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
    texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    report.videoTextureInitialized = true;

    const targetTime = Math.min(video.duration * 0.5, video.duration - 0.001);
    const seeked = waitForVideoEvent(video, "seeked", 5000);
    try {
      video.currentTime = targetTime;
      const seekResult = await seeked;
      report.seekSuccess =
        seekResult.ok && Math.abs(video.currentTime - targetTime) < 0.1;
      if (!report.seekSuccess) {
        report.seekError = seekResult.error || "The requested frame was not reached.";
      }
    } catch (error) {
      report.seekError = `${error.name}: ${error.message}`;
    }
  } finally {
    if (texture) texture.dispose();
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
  }

  return report;
}

export async function inspectAllVideoAssets(assets) {
  const reports = [];
  for (const asset of assets) {
    reports.push(await inspectVideoAsset(asset));
  }
  return reports;
}

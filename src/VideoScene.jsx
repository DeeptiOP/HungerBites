import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Component, useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { videoScenes } from "./videoAssets.js";

gsap.registerPlugin(ScrollTrigger);

const POUR_ID = "pour";
const LATTE_ID = "latte-art";
const FADE_START = 0.57;
const FADE_END = 0.7;
const FADE_MIDDLE = (FADE_START + FADE_END) / 2;
const EXIT_START = 0.88;
const LATTE_PRELOAD_START = 0.38;
const VIDEO_FRAME_SCALE = 0.92;

class SceneErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Unable to render the HungerBites video scene.", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="scene-fallback" role="status">
          The video scene is unavailable. The café experience is still ready.
        </div>
      );
    }

    return this.props.children;
  }
}

function ContextWatcher({ onContextLost, onContextRestored }) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = (event) => {
      event.preventDefault();
      onContextLost();
    };

    canvas.addEventListener("webglcontextlost", handleLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);
    return () => {
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
    };
  }, [gl, onContextLost, onContextRestored]);

  return null;
}

function VideoTexturePlane({
  asset,
  groupRef,
  load,
  materialRef,
  onMetadata,
  onPlaybackState,
  reducedMotion,
  scrubRefs,
}) {
  const invalidate = useThree((state) => state.invalidate);
  const viewport = useThree((state) => state.viewport);
  const [texture, setTexture] = useState(null);
  const [frameSize, setFrameSize] = useState([16, 9]);
  const videoRef = useRef(null);
  const reducedMotionRef = useRef(reducedMotion);
  const playbackStateRef = useRef(onPlaybackState);
  reducedMotionRef.current = reducedMotion;
  playbackStateRef.current = onPlaybackState;

  useEffect(() => {
    let disposed = false;
    let hasMetadata = false;
    let seekInFlight = false;
    let targetProgress = 0;
    let scheduledFrame = 0;
    let throttleTimer = 0;
    let lastSeekAt = -Infinity;
    const minSeekInterval = window.matchMedia("(max-width: 700px)").matches
      ? 80
      : 32;
    const video = document.createElement("video");
    const videoTexture = new THREE.VideoTexture(video);
    const setPlaybackState = (state, details = null) => {
      if (!disposed) playbackStateRef.current(asset.id, state, details);
    };

    const getTargetTime = () => {
      const progress = reducedMotionRef.current ? 0 : targetProgress;
      return Math.min(
        video.duration * progress,
        Math.max(0, video.duration - 0.001),
      );
    };
    const seekToLatestProgress = () => {
      scheduledFrame = 0;
      if (
        disposed ||
        document.hidden ||
        !hasMetadata ||
        seekInFlight ||
        video.seeking ||
        video.readyState < HTMLMediaElement.HAVE_METADATA
      ) {
        return;
      }

      const targetTime = getTargetTime();
      if (Math.abs(video.currentTime - targetTime) < 0.025) return;

      seekInFlight = true;
      lastSeekAt = performance.now();
      try {
        video.currentTime = targetTime;
      } catch (error) {
        seekInFlight = false;
        setPlaybackState("error", {
          code: video.error?.code ?? null,
          message: `Unable to seek ${asset.filename}: ${error.message}`,
        });
      }
    };
    function scheduleSeek() {
      if (
        disposed ||
        scheduledFrame ||
        throttleTimer ||
        seekInFlight ||
        document.hidden
      ) {
        return;
      }
      const wait = minSeekInterval - (performance.now() - lastSeekAt);
      if (wait > 0) {
        throttleTimer = window.setTimeout(() => {
          throttleTimer = 0;
          scheduleSeek();
        }, wait);
        return;
      }
      scheduledFrame = window.requestAnimationFrame(seekToLatestProgress);
    }
    const requestSeek = (progress) => {
      targetProgress = Math.max(0, Math.min(1, progress));
      scheduleSeek();
    };
    const handleSeeking = () => {
      seekInFlight = true;
    };
    const handleSeeked = () => {
      seekInFlight = false;
      videoTexture.needsUpdate = true;
      invalidate();
      const targetTime = getTargetTime();
      if (Math.abs(video.currentTime - targetTime) >= 0.025) scheduleSeek();
    };
    const handleMetadata = () => {
      hasMetadata = Number.isFinite(video.duration) && video.duration > 0;
      setFrameSize([video.videoWidth || 16, video.videoHeight || 9]);
      setPlaybackState("metadata", {
        width: video.videoWidth,
        height: video.videoHeight,
        duration: video.duration,
      });
      onMetadata();
      scheduleSeek();
    };
    const handleData = () => {
      setTexture(videoTexture);
      videoTexture.needsUpdate = true;
      invalidate();
      setPlaybackState(
        reducedMotionRef.current ? "reduced-motion" : "ready",
        { readyState: video.readyState },
      );
      onMetadata();
      scheduleSeek();
    };
    const handleError = () =>
      setPlaybackState("error", {
        code: video.error?.code ?? null,
        message:
          video.error?.message || "The browser could not load or decode this video.",
      });
    const handleVisibility = () => {
      if (document.hidden) {
        video.pause();
      } else {
        scheduleSeek();
      }
    };

    video.muted = true;
    video.playsInline = true;
    video.loop = false;
    video.preload = asset.preload;
    video.crossOrigin = "anonymous";
    video.style.cssText =
      "position:fixed;left:-2px;top:-2px;width:2px;height:2px;opacity:0;pointer-events:none;";
    videoTexture.colorSpace = THREE.SRGBColorSpace;
    videoTexture.minFilter = THREE.LinearFilter;
    videoTexture.magFilter = THREE.LinearFilter;
    videoTexture.generateMipmaps = false;

    video.addEventListener("loadedmetadata", handleMetadata);
    video.addEventListener("loadeddata", handleData);
    video.addEventListener("seeking", handleSeeking);
    video.addEventListener("seeked", handleSeeked);
    video.addEventListener("error", handleError);
    document.addEventListener("visibilitychange", handleVisibility);
    document.body.append(video);
    videoRef.current = video;
    scrubRefs.current[asset.id] = requestSeek;
    setPlaybackState("loading");

    return () => {
      disposed = true;
      window.cancelAnimationFrame(scheduledFrame);
      window.clearTimeout(throttleTimer);
      video.pause();
      video.removeAttribute("src");
      video.load();
      video.remove();
      videoTexture.dispose();
      videoRef.current = null;
      delete scrubRefs.current[asset.id];
      video.removeEventListener("loadedmetadata", handleMetadata);
      video.removeEventListener("loadeddata", handleData);
      video.removeEventListener("seeking", handleSeeking);
      video.removeEventListener("seeked", handleSeeked);
      video.removeEventListener("error", handleError);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [asset, invalidate, onMetadata, scrubRefs]);

  useEffect(() => {
    const video = videoRef.current;
    if (!load || !video || video.getAttribute("src")) return undefined;
    const sourceFrame = window.requestAnimationFrame(() => {
      video.src = asset.src;
      video.load();
    });
    return () => window.cancelAnimationFrame(sourceFrame);
  }, [asset.id, asset.src, load]);

  useEffect(() => {
    const scrub = scrubRefs.current[asset.id];
    if (reducedMotion) {
      scrub?.(0);
      playbackStateRef.current(asset.id, "reduced-motion");
    } else if (
      videoRef.current?.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
    ) {
      playbackStateRef.current(asset.id, "ready");
    }
  }, [asset.id, reducedMotion, scrubRefs]);

  const aspect = frameSize[0] / frameSize[1] || 16 / 9;
  const height = Math.max(viewport.height, viewport.width / aspect) * VIDEO_FRAME_SCALE;
  const width = height * aspect;

  return (
    <group ref={groupRef}>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          ref={materialRef}
          map={texture}
          color={texture ? "#c8b7a3" : asset.color}
          transparent
          opacity={asset.id === POUR_ID ? 1 : 0}
          toneMapped={false}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

function VideoSceneContent({
  loadedVideoIds,
  onMetadata,
  onPlaybackState,
  onScrollProgress,
  pinRef,
  reducedMotion,
  scrubRefs,
}) {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const cameraTarget = useRef(new THREE.Vector3());
  const pourGroup = useRef();
  const latteGroup = useRef();
  const pourMaterial = useRef();
  const latteMaterial = useRef();

  useEffect(() => {
    const home = document.getElementById("home");
    const craft = document.getElementById("craft");
    if (!home || !craft || !pourGroup.current || !latteGroup.current) {
      console.error("The video scroll experience requires #home and #craft sections.");
      return undefined;
    }

    camera.position.set(0, 0.08, 8.2);
    cameraTarget.current.set(0, 0, 0);
    gsap.set(pourGroup.current.position, { x: 0, y: 0, z: 0 });
    gsap.set(pourGroup.current.scale, { x: 1, y: 1, z: 1 });
    gsap.set(latteGroup.current.position, { x: 0, y: 0, z: 0.03 });
    gsap.set(latteGroup.current.scale, { x: 1, y: 1, z: 1 });
    gsap.set(pourMaterial.current, { opacity: 1 });
    gsap.set(latteMaterial.current, { opacity: 0 });

    const handleProgress = (progress) => {
      scrubRefs.current[POUR_ID]?.(progress / FADE_END);
      scrubRefs.current[LATTE_ID]?.(
        (progress - FADE_START) / (EXIT_START - FADE_START),
      );
      onScrollProgress(progress);
      invalidate();
    };

    const context = gsap.context(() => {
      let timeline;
      timeline = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: () => handleProgress(timeline.progress()),
        scrollTrigger: {
          trigger: home,
          start: "top top",
          endTrigger: craft,
          end: "bottom top",
          pin: pinRef.current,
          pinSpacing: false,
          scrub: reducedMotion ? true : 0.75,
          invalidateOnRefresh: true,
          onUpdate: invalidate,
          onRefresh: (self) => {
            handleProgress(self.progress);
          },
        },
      });

      if (!reducedMotion) {
        timeline
          .to(
            camera.position,
            { x: -0.07, y: 0.02, z: 7.85, duration: FADE_START },
            0,
          )
          .to(
            cameraTarget.current,
            { x: 0.1, y: -0.02, z: 0, duration: FADE_START },
            0,
          )
          .to(
            pourGroup.current.position,
            { x: -0.08, y: 0.02, z: 0.12, duration: FADE_START },
            0,
          )
          .to(
            pourGroup.current.scale,
            { x: 1.035, y: 1.035, z: 1, duration: FADE_START },
            0,
          )
          .to(
            pourGroup.current.rotation,
            { y: -0.018, z: 0.008, duration: FADE_START },
            0,
          )
          .to(
            camera.position,
            { x: 0.04, y: -0.02, z: 7.85, duration: 0.28 },
            FADE_END,
          )
          .to(
            cameraTarget.current,
            { x: -0.04, y: 0.02, z: 0, duration: 0.28 },
            FADE_END,
          )
          .to(
            latteGroup.current.position,
            { x: 0.04, y: -0.015, z: 0.08, duration: 0.3 },
            FADE_START,
          )
          .to(
            latteGroup.current.scale,
            { x: 1.025, y: 1.025, z: 1, duration: 0.3 },
            FADE_START,
          )
          .to(
            latteGroup.current.rotation,
            { y: 0.012, z: -0.006, duration: 0.3 },
            FADE_START,
          )
          .to(
            camera.position,
            { x: 0, y: 0.08, z: 8.2, duration: 0.12 },
            EXIT_START,
          )
          .to(
            cameraTarget.current,
            { x: 0, y: 0, z: 0, duration: 0.12 },
            EXIT_START,
          );
      }

      if (reducedMotion) {
        timeline
          .set(pourMaterial.current, { opacity: 0 }, FADE_START)
          .set(latteMaterial.current, { opacity: 1 }, FADE_START)
          .set(latteMaterial.current, { opacity: 0 }, 1);
      } else {
        timeline
          .to(
            pourMaterial.current,
            { opacity: 0, duration: FADE_END - FADE_START },
            FADE_START,
          )
          .to(
            latteMaterial.current,
            { opacity: 1, duration: FADE_END - FADE_START },
            FADE_START,
          )
          .to(
            latteMaterial.current,
            { opacity: 0, duration: 1 - EXIT_START },
            EXIT_START,
          );
      }
    });

    const refreshFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    const handleLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", handleLoad);
    return () => {
      window.cancelAnimationFrame(refreshFrame);
      window.removeEventListener("load", handleLoad);
      context.revert();
    };
  }, [camera, invalidate, onScrollProgress, pinRef, reducedMotion, scrubRefs]);

  useFrame(() => {
    camera.lookAt(cameraTarget.current);
  });

  return (
    <>
      {videoScenes.map((asset) => {
        const isPour = asset.id === POUR_ID;
        return (
          <VideoTexturePlane
            key={asset.id}
            asset={asset}
            groupRef={isPour ? pourGroup : latteGroup}
            load={loadedVideoIds.includes(asset.id)}
            materialRef={isPour ? pourMaterial : latteMaterial}
            onMetadata={onMetadata}
            onPlaybackState={onPlaybackState}
            reducedMotion={reducedMotion}
            scrubRefs={scrubRefs}
          />
        );
      })}
    </>
  );
}

export default function VideoScene() {
  const sceneRef = useRef(null);
  const scrubRefs = useRef(Object.create(null));
  const latteRequestedRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const [loadedVideoIds, setLoadedVideoIds] = useState([POUR_ID]);
  const [activeSceneId, setActiveSceneId] = useState(POUR_ID);
  const [playback, setPlayback] = useState({});
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const siteShell = sceneRef.current?.closest(".site-shell");
    return () => {
      if (siteShell) delete siteShell.dataset.videoScene;
    };
  }, []);

  const handleScrollProgress = useCallback((progress) => {
    if (progress >= LATTE_PRELOAD_START && !latteRequestedRef.current) {
      latteRequestedRef.current = true;
      setLoadedVideoIds([POUR_ID, LATTE_ID]);
    }

    const primarySceneId =
      progress >= 1 ? null : progress < FADE_MIDDLE ? POUR_ID : LATTE_ID;
    setActiveSceneId(primarySceneId);
    const siteShell = sceneRef.current?.closest(".site-shell");
    if (siteShell) {
      if (primarySceneId) {
        siteShell.dataset.videoScene = primarySceneId;
      } else {
        delete siteShell.dataset.videoScene;
      }
    }
    if (sceneRef.current) {
      sceneRef.current.dataset.scrollProgress = progress.toFixed(3);
    }
  }, []);
  const handleMetadata = useCallback(() => {
    window.requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);
  const handlePlaybackState = useCallback((sceneId, state, details = null) => {
    setPlayback((previous) => ({
      ...previous,
      [sceneId]: { state, details },
    }));
  }, []);
  const handleContextLost = useCallback(() => setWebglUnavailable(true), []);
  const handleContextRestored = useCallback(
    () => setWebglUnavailable(false),
    [],
  );

  const activeScene = videoScenes.find((scene) => scene.id === activeSceneId);
  const sceneState = activeSceneId
    ? playback[activeSceneId]?.state ?? "loading"
    : "inactive";
  const shouldShowSceneMessage =
    activeScene &&
    ["error", "reduced-motion"].includes(sceneState);

  return (
    <div
      className="coffee-scene-layer"
      ref={sceneRef}
      data-active-scene={activeSceneId ?? "none"}
      data-video-state={sceneState}
    >
      {webglUnavailable && (
        <div className="scene-fallback" role="status">
          The video scene paused. The café experience is still ready.
        </div>
      )}
      <SceneErrorBoundary>
        <Canvas
          className="coffee-canvas"
          aria-hidden="true"
          dpr={
            window.matchMedia("(max-width: 700px)").matches
              ? [1, 1.1]
              : [1, 1.3]
          }
          frameloop="demand"
          camera={{ position: [0, 0.08, 8.2], fov: 42, near: 0.1, far: 100 }}
          gl={{
            alpha: true,
            antialias: !window.matchMedia("(max-width: 700px)").matches,
            powerPreference: "low-power",
          }}
          fallback={
            <div className="scene-fallback" role="status">
              The video scene needs WebGL. The rest of the café site remains available.
            </div>
          }
          onCreated={({ gl }) => {
            gl.setClearColor("#201712", 0);
          }}
        >
          <ContextWatcher
            onContextLost={handleContextLost}
            onContextRestored={handleContextRestored}
          />
          <VideoSceneContent
            loadedVideoIds={loadedVideoIds}
            onMetadata={handleMetadata}
            onPlaybackState={handlePlaybackState}
            onScrollProgress={handleScrollProgress}
            pinRef={sceneRef}
            reducedMotion={reducedMotion}
            scrubRefs={scrubRefs}
          />
        </Canvas>
      </SceneErrorBoundary>
      {activeScene && shouldShowSceneMessage && (
        <div className="video-scene-status" aria-live="polite">
          <strong>{activeScene.filename}</strong>
          <span>
            {sceneState === "error"
              ? `Video unavailable: ${playback[activeSceneId]?.details?.message || "unable to load or decode."}`
              : "Still frame shown for reduced motion."}
          </span>
        </div>
      )}
    </div>
  );
}

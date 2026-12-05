import { useReducedMotion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { pizzas } from "./data/pizzas.js";

gsap.registerPlugin(ScrollTrigger);

const SCROLL_TRIGGER_ID = "pizza-showcase";
const LAST_INDEX = pizzas.length - 1;
const ARC_SEGMENTS = 256;

function getPizzaPositions(width, height, isMobile) {
  const radiusX = Math.min(width * (isMobile ? 0.38 : 0.4), isMobile ? 160 : 430);
  const radiusY = Math.min(height * (isMobile ? 0.4 : 0.38), isMobile ? 190 : 270);
  const cumulativeLengths = [0];

  for (let segment = 1; segment <= ARC_SEGMENTS; segment += 1) {
    const previousAngle = Math.PI * (1 - (segment - 1) / ARC_SEGMENTS);
    const angle = Math.PI * (1 - segment / ARC_SEGMENTS);
    const deltaX = radiusX * (Math.cos(angle) - Math.cos(previousAngle));
    const deltaY = -radiusY * (Math.sin(angle) - Math.sin(previousAngle));
    cumulativeLengths.push(
      cumulativeLengths[segment - 1] + Math.hypot(deltaX, deltaY),
    );
  }

  const totalLength = cumulativeLengths[ARC_SEGMENTS];
  let segment = 1;

  return pizzas.map((_, index) => {
    const progress = index / LAST_INDEX;
    const targetLength = totalLength * progress;

    while (
      segment < ARC_SEGMENTS &&
      cumulativeLengths[segment] < targetLength
    ) {
      segment += 1;
    }

    const segmentStart = cumulativeLengths[segment - 1];
    const segmentLength = cumulativeLengths[segment] - segmentStart;
    const segmentProgress = segmentLength
      ? (targetLength - segmentStart) / segmentLength
      : 0;
    const angle = Math.PI * (
      1 - (segment - 1 + segmentProgress) / ARC_SEGMENTS
    );

    return {
      x: Math.cos(angle) * radiusX,
      y: -Math.sin(angle) * radiusY,
      z: Math.sin(angle) * (isMobile ? 28 : 54),
      rotation: (0.5 - progress) * 14,
    };
  });
}

export default function PizzaWheel({ onScrollTo, onOrder }) {
  const sectionRef = useRef(null);
  const wheelVisualRef = useRef(null);
  const featuredImageRef = useRef(null);
  const contentRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  const [wheelSize, setWheelSize] = useState({ width: 0, height: 0 });
  const pizzaPositions = useMemo(
    () => getPizzaPositions(
      wheelSize.width,
      wheelSize.height,
      viewport.width <= 700,
    ),
    [viewport.width, wheelSize.width, wheelSize.height],
  );
  const activePizza = pizzas[activeIndex];

  const updateStage = useCallback((progress) => {
    const nextIndex = Math.min(
      LAST_INDEX,
      Math.round(progress * LAST_INDEX),
    );
    setActiveIndex((currentIndex) =>
      currentIndex === nextIndex ? currentIndex : nextIndex,
    );

    const section = sectionRef.current;
    if (!section) return;

    section.dataset.scrollProgress = progress.toFixed(3);
    section.style.setProperty(
      "--pizza-camera-scale",
      (1 + (reducedMotion ? 0 : 0.035 * Math.sin(Math.PI * progress))).toFixed(4),
    );
    section.style.setProperty(
      "--pizza-parallax-x",
      `${((progress - 0.5) * 14).toFixed(1)}px`,
    );
    section.style.setProperty(
      "--pizza-parallax-y",
      `${((0.5 - progress) * 9).toFixed(1)}px`,
    );
  }, [reducedMotion]);

  useEffect(() => {
    let resizeFrame = 0;
    const handleResize = () => {
      window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(() => {
        setViewport({ width: window.innerWidth, height: window.innerHeight });
      });
    };

    const wheelVisual = wheelVisualRef.current;
    const resizeObserver = new ResizeObserver(([entry]) => {
      setWheelSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });

    if (wheelVisual) resizeObserver.observe(wheelVisual);
    window.addEventListener("resize", handleResize, { passive: true });
    return () => {
      window.cancelAnimationFrame(resizeFrame);
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const context = gsap.context(() => {
      ScrollTrigger.create({
        id: SCROLL_TRIGGER_ID,
        trigger: section,
        start: "top top",
        end: () => `+=${window.innerHeight * LAST_INDEX}`,
        pin: section,
        scrub: reducedMotion ? true : 0.65,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => updateStage(self.progress),
        onRefresh: (self) => updateStage(self.progress),
      });
    }, section);

    const refreshFrame = window.requestAnimationFrame(() =>
      ScrollTrigger.refresh(),
    );
    const handleLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", handleLoad);

    return () => {
      window.cancelAnimationFrame(refreshFrame);
      window.removeEventListener("load", handleLoad);
      context.revert();
    };
  }, [reducedMotion, updateStage]);

  useEffect(() => {
    const image = featuredImageRef.current;
    const content = contentRef.current;
    if (!image || !content) return undefined;

    if (reducedMotion) {
      gsap.set([image, content], { clearProps: "all" });
      return undefined;
    }

    const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
    timeline
      .fromTo(
        image,
        { autoAlpha: 0, scale: 0.92, rotateY: -7 },
        { autoAlpha: 1, scale: 1, rotateY: 0, duration: 0.58 },
      )
      .fromTo(
        content,
        { autoAlpha: 0, y: 12 },
        { autoAlpha: 1, y: 0, duration: 0.4 },
        0.08,
      );

    return () => timeline.kill();
  }, [activeIndex, reducedMotion]);

  const selectIndex = useCallback((index) => {
    const trigger = ScrollTrigger.getById(SCROLL_TRIGGER_ID);
    if (!trigger) return;
    const progress = Math.max(0, Math.min(1, index / LAST_INDEX));
    onScrollTo(trigger.start + (trigger.end - trigger.start) * progress);
  }, [onScrollTo]);

  const handleKeyDown = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    selectIndex(Math.max(0, Math.min(LAST_INDEX, activeIndex + direction)));
  };

  return (
    <section
      className="pizza-showcase"
      id="pizza-showcase"
      ref={sectionRef}
      role="region"
      aria-label="Choose a pizza"
      aria-roledescription="scroll-controlled pizza showcase"
      tabIndex={0}
      data-active-pizza={activePizza.id}
      data-active-index={activeIndex}
      data-scroll-progress="0"
      onKeyDown={handleKeyDown}
    >
      <div className="pizza-atmosphere" aria-hidden="true" />
      <div className="pizza-showcase-copy" aria-live="polite">
        <p className="eyebrow pizza-showcase-eyebrow">THE HUNGERBITES PIZZA SELECTION</p>
        <p className="pizza-stage-index">
          {String(activeIndex + 1).padStart(2, "0")} <span>/</span>{" "}
          {String(pizzas.length).padStart(2, "0")}
        </p>
        <div className="pizza-copy-state" key={activePizza.id} ref={contentRef}>
          <h2>{activePizza.name}</h2>
          <p className="pizza-description">{activePizza.description}</p>
          <div className="pizza-order-row">
            <span className="pizza-price">${activePizza.price.toFixed(2)}</span>
            <button
              className="pizza-order-button"
              type="button"
              onClick={() => onOrder(activePizza)}
            >
              ORDER NOW <ArrowRight size={15} />
            </button>
          </div>
        </div>
        <div className="pizza-stage-indicators" aria-label="Pizza selection">
          {pizzas.map((pizza, index) => (
            <button
              key={pizza.id}
              className={index === activeIndex ? "is-active" : ""}
              type="button"
              aria-label={`Select ${pizza.name}`}
              aria-current={index === activeIndex ? "step" : undefined}
              onClick={() => selectIndex(index)}
            />
          ))}
        </div>
        <p className="pizza-scroll-hint">SCROLL OR USE ← → TO EXPLORE</p>
      </div>

      <div className="pizza-wheel-visual" ref={wheelVisualRef}>
        <div className="pizza-wheel" aria-label="Pizza varieties arranged in a semicircle">
          {pizzas.map((pizza, index) => {
            const position = pizzaPositions[index];
            const isActive = index === activeIndex;

            return (
              <button
                className={`pizza-wheel-item${isActive ? " is-active" : ""}`}
                key={pizza.id}
                type="button"
                style={{
                  "--pizza-x": `${position.x.toFixed(1)}px`,
                  "--pizza-y": `${position.y.toFixed(1)}px`,
                  "--pizza-z": `${position.z.toFixed(1)}px`,
                  "--pizza-rotation": `${position.rotation.toFixed(1)}deg`,
                }}
                aria-label={`Select ${pizza.name}`}
                aria-pressed={isActive}
                onClick={() => selectIndex(index)}
              >
                <img
                  src={pizza.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable="false"
                />
              </button>
            );
          })}
          <div className="pizza-featured" key={activePizza.id}>
            <img
              ref={featuredImageRef}
              src={activePizza.image}
              alt={`${activePizza.name} pizza`}
              fetchPriority="high"
              decoding="async"
              draggable="false"
            />
          </div>
        </div>
        <p className="pizza-wheel-caption" aria-hidden="true">
          CRAFTED FOR THE TABLE
        </p>
      </div>
    </section>
  );
}

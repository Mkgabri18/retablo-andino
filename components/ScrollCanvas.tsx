"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import { useScroll, useMotionValueEvent, motion, AnimatePresence } from "framer-motion";
import { siteConfig } from "@/config/site";
import { Preloader } from "./Preloader";
import { ChevronDown, Award, ICON_MAP } from "./Icons";

export const ScrollCanvas: React.FC = () => {
  const { scrollCanvas, features, theme } = siteConfig;
  const totalFrames = scrollCanvas.totalFrames;
  const readyThreshold = Math.min(scrollCanvas.readyThreshold, totalFrames);
  const debugMode = features.enableDebugHud;
  const chapters = scrollCanvas.chapters;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Preallocated image buffer storing HTMLImageElements
  const imagesRef = useRef<(HTMLImageElement | null)[]>(
    new Array(totalFrames).fill(null)
  );

  // Animation frame & lerping refs
  const targetFrameIndex = useRef<number>(0);
  const lerpedFrame = useRef<number>(0);
  const lastDrawnIndex = useRef<number>(-1);
  const needsRedraw = useRef<boolean>(true);
  const animationFrameId = useRef<number | null>(null);
  const isMobileRef = useRef<boolean>(false);

  // UI state
  const [loadedCount, setLoadedCount] = useState<number>(0);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [currentProgress, setCurrentProgress] = useState<number>(0);
  const [currentFrameDisplay, setCurrentFrameDisplay] = useState<number>(1);
  const [activeChapter, setActiveChapter] = useState<number>(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const getFrameUrl = useCallback(
    (index: number) => {
      const frameNum = String(index + 1).padStart(scrollCanvas.framePadLength, "0");
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      return `${basePath}${scrollCanvas.frameDirectory}/${scrollCanvas.framePrefix}${frameNum}.${scrollCanvas.frameExtension}`;
    },
    [
      scrollCanvas.frameDirectory,
      scrollCanvas.frameExtension,
      scrollCanvas.framePadLength,
      scrollCanvas.framePrefix,
    ]
  );

  /**
   * Draws the requested frame (or nearest loaded neighbor) onto the canvas.
   * - Desktop/landscape: object-contain (keeps full frame visible)
   * - Mobile/portrait: object-cover (avoids large letterbox bars)
   */
  const drawFrame = useCallback(
    (frameIdx: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return;

      const cWidth = canvas.width;
      const cHeight = canvas.height;

      ctx.fillStyle = theme.canvasBackground;
      ctx.fillRect(0, 0, cWidth, cHeight);

      let imgToDraw = imagesRef.current[frameIdx];
      if (!imgToDraw) {
        for (let offset = 1; offset < totalFrames; offset++) {
          if (frameIdx - offset >= 0 && imagesRef.current[frameIdx - offset]) {
            imgToDraw = imagesRef.current[frameIdx - offset];
            break;
          }
          if (frameIdx + offset < totalFrames && imagesRef.current[frameIdx + offset]) {
            imgToDraw = imagesRef.current[frameIdx + offset];
            break;
          }
        }
      }

      if (!imgToDraw || !imgToDraw.complete || imgToDraw.naturalWidth === 0) {
        return;
      }

      const imgWidth = imgToDraw.naturalWidth;
      const imgHeight = imgToDraw.naturalHeight;

      const scale = Math.max(cWidth / imgWidth, cHeight / imgHeight);

      const drawWidth = imgWidth * scale;
      const drawHeight = imgHeight * scale;
      const offsetX = (cWidth - drawWidth) / 2;
      const offsetY = (cHeight - drawHeight) / 2;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      try {
        ctx.drawImage(imgToDraw, offsetX, offsetY, drawWidth, drawHeight);
        lastDrawnIndex.current = frameIdx;
      } catch (e) {
        console.warn("drawImage trap:", e);
      }
    },
    [theme.canvasBackground, totalFrames]
  );

  // Responsive Retina buffer scaler
  const handleResize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    isMobileRef.current = window.innerWidth < 768 || window.innerHeight > window.innerWidth;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();

    const newWidth = Math.floor(rect.width * dpr);
    const newHeight = Math.floor(rect.height * dpr);

    if (canvas.width !== newWidth || canvas.height !== newHeight) {
      canvas.width = newWidth;
      canvas.height = newHeight;
      needsRedraw.current = true;
      drawFrame(targetFrameIndex.current);
    }
  }, [drawFrame]);

  // Priority-queued asset preloader
  useEffect(() => {
    let isCancelled = false;
    let completed = 0;
    let readyTriggered = false;

    const loadFrame = (index: number): Promise<void> => {
      return new Promise((resolve) => {
        const img = new Image();
        img.src = getFrameUrl(index);

        const onDone = () => {
          if (!isCancelled) {
            imagesRef.current[index] = img;
            completed++;
            setLoadedCount(completed);

            if (completed === 1) {
              handleResize();
              drawFrame(0);
            }

            if (Math.round(lerpedFrame.current) === index) {
              needsRedraw.current = true;
            }

            if (completed >= readyThreshold && !readyTriggered) {
              readyTriggered = true;
              setIsReady(true);
            }
          }
          resolve();
        };

        const onError = () => {
          resolve();
        };

        if (typeof img.decode === "function") {
          img
            .decode()
            .then(onDone)
            .catch(() => {
              img.onload = onDone;
              img.onerror = onError;
            });
        } else {
          (img as HTMLImageElement).onload = onDone;
          (img as HTMLImageElement).onerror = onError;
        }
      });
    };

    const loadAllFrames = async () => {
      const priorityQueue: number[] = [];
      const initialBatch = Math.min(30, totalFrames);

      // 1. Initial frames for instant startup
      for (let i = 0; i < initialBatch; i++) priorityQueue.push(i);
      // 2. Milestone checkpoints across sequence
      for (let i = initialBatch; i < totalFrames; i += 10) priorityQueue.push(i);
      // 3. Remaining frames
      for (let i = 0; i < totalFrames; i++) {
        if (!priorityQueue.includes(i)) priorityQueue.push(i);
      }

      let cursor = 0;
      const worker = async () => {
        while (cursor < priorityQueue.length && !isCancelled) {
          const idx = priorityQueue[cursor++];
          if (idx !== undefined && !imagesRef.current[idx]) {
            await loadFrame(idx);
          }
        }
      };

      const workers = Array.from(
        { length: scrollCanvas.concurrentDownloadLimit },
        () => worker()
      );
      await Promise.all(workers);

      if (!isCancelled) {
        setIsReady(true);
      }
    };

    loadAllFrames();

    return () => {
      isCancelled = true;
    };
  }, [drawFrame, getFrameUrl, handleResize, readyThreshold, scrollCanvas.concurrentDownloadLimit, totalFrames]);

  // 60fps render loop with frame lerping
  useEffect(() => {
    const loop = () => {
      const target = targetFrameIndex.current;
      const diff = target - lerpedFrame.current;

      const lerpFactor = isMobileRef.current ? 0.28 : 0.22;
      if (Math.abs(diff) > 0.05) {
        lerpedFrame.current += diff * lerpFactor;
      } else {
        lerpedFrame.current = target;
      }

      const frameToDraw = Math.min(
        totalFrames - 1,
        Math.max(0, Math.round(lerpedFrame.current))
      );

      if (frameToDraw !== lastDrawnIndex.current || needsRedraw.current) {
        drawFrame(frameToDraw);
        needsRedraw.current = false;
      }

      animationFrameId.current = requestAnimationFrame(loop);
    };

    animationFrameId.current = requestAnimationFrame(loop);

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [drawFrame, totalFrames]);

  // Window resize listener
  useEffect(() => {
    handleResize();
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, [handleResize]);

  // Native scroll listener
  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const totalScrollable = containerRef.current.offsetHeight - window.innerHeight;
      if (totalScrollable <= 0) return;

      const rawProgress = -rect.top / totalScrollable;
      const clampedProgress = Math.min(1, Math.max(0, rawProgress));

      const targetIdx = Math.min(
        totalFrames - 1,
        Math.max(0, Math.floor(clampedProgress * (totalFrames - 1)))
      );

      targetFrameIndex.current = targetIdx;
      setCurrentProgress(clampedProgress);
      setCurrentFrameDisplay(targetIdx + 1);

      const chapterIdx = chapters.findIndex(
        (sec) => clampedProgress >= sec.range[0] && clampedProgress <= sec.range[1]
      );
      if (chapterIdx !== -1) {
        setActiveChapter(chapterIdx);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [chapters, totalFrames]);

  // Framer Motion scroll backup listener
  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const clampedProgress = Math.min(1, Math.max(0, latest));
    const targetIdx = Math.min(
      totalFrames - 1,
      Math.max(0, Math.floor(clampedProgress * (totalFrames - 1)))
    );

    targetFrameIndex.current = targetIdx;
    setCurrentProgress(clampedProgress);
    setCurrentFrameDisplay(targetIdx + 1);

    const chapterIdx = chapters.findIndex(
      (sec) => clampedProgress >= sec.range[0] && clampedProgress <= sec.range[1]
    );
    if (chapterIdx !== -1 && chapterIdx !== activeChapter) {
      setActiveChapter(chapterIdx);
    }
  });

  const activeMetric =
    chapters[activeChapter]?.metric ?? chapters[0]?.metric ?? "";

  const scrollToChapter = (startProgress: number) => {
    if (!containerRef.current) return;
    const containerTop = containerRef.current.offsetTop;
    const containerHeight = containerRef.current.offsetHeight - window.innerHeight;
    const targetY = containerTop + containerHeight * startProgress;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  return (
    <>
      <Preloader
        progress={Math.min(100, (loadedCount / totalFrames) * 100)}
        isLoaded={isReady}
        totalFrames={totalFrames}
        loadedFrames={loadedCount}
      />

      {/* Sticky Scrollytelling Container */}
      <div
        id={scrollCanvas.sectionId}
        ref={containerRef}
        className="relative w-full bg-background select-none"
        style={{ height: `${scrollCanvas.scrollHeightVh}vh`, position: "relative" }}
      >
        <div
          className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center z-10"
          style={{ position: "sticky", top: 0, height: "100vh", width: "100%" }}
        >
          {/* HTML5 Canvas */}
          <canvas
            ref={canvasRef}
            className="w-full h-full pointer-events-none block"
            style={{ backgroundColor: theme.canvasBackground }}
          />

          {/* Desktop Vignette Gradients */}
          <div className="absolute inset-0 pointer-events-none hidden md:block bg-gradient-to-t from-background/60 via-transparent to-background/60 opacity-45" />
          <div className="absolute inset-0 pointer-events-none hidden md:block bg-gradient-to-r from-background/40 via-transparent to-background/40" />

          {/* Mobile Vignette Gradient */}
          <div className="absolute inset-0 pointer-events-none md:hidden bg-gradient-to-b from-background/70 via-transparent to-background/80" />

          {/* Initial Overlay Hero (0% - 8% scroll) */}
          <motion.div
            animate={{
              opacity: currentProgress < 0.08 ? 1 : 0,
              y: currentProgress < 0.08 ? 0 : -30,
              pointerEvents: currentProgress < 0.08 ? "auto" : "none",
            }}
            transition={{ duration: 0.5 }}
            className="absolute top-20 sm:top-24 md:top-28 left-4 right-4 sm:left-12 md:left-20 md:right-auto max-w-xl z-20"
          >
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full border border-accent/40 bg-accent/10 text-[9px] sm:text-[10px] font-mono tracking-widest text-accent uppercase mb-3 sm:mb-4">
              <Award className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
              <span>{scrollCanvas.overlayHero.badge}</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-light text-foreground/95 tracking-tight mb-3 sm:mb-4">
              {scrollCanvas.overlayHero.headline}
            </h1>

            <p className="hidden sm:block text-xs sm:text-sm text-foreground/70 font-light leading-relaxed max-w-sm sm:max-w-md mb-4 sm:mb-6">
              {scrollCanvas.overlayHero.description}
            </p>

            <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-mono text-accent tracking-widest uppercase">
              <span className="hidden sm:inline">
                {scrollCanvas.overlayHero.scrollCtaDesktop}
              </span>
              <span className="sm:hidden">
                {scrollCanvas.overlayHero.scrollCtaMobile}
              </span>
              <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
            </div>
          </motion.div>

          {/* Top HUD */}
          <div className="absolute top-[68px] sm:top-6 left-4 right-4 sm:left-12 sm:right-12 flex justify-between items-start text-xs font-mono tracking-widest uppercase z-30 pointer-events-none">
            <div className="hidden sm:flex flex-col gap-1">
              <div className="flex items-center gap-2 text-foreground/90">
                <span className="w-2 h-2 rounded-full bg-accent shadow-[0_0_8px_rgb(var(--color-accent))]" />
                <span className="font-semibold text-accent">
                  {scrollCanvas.topHudTitle}
                </span>
              </div>
              <span className="text-foreground/40 text-[10px]">
                {scrollCanvas.topHudSubtitle}
              </span>
            </div>

            {debugMode && (
              <div className="flex items-center gap-2 sm:gap-4">
                <div className="hidden sm:flex flex-col items-end text-right">
                  <span className="text-foreground/40 text-[10px]">
                    {scrollCanvas.metricLabel}
                  </span>
                  <span className="text-accent font-semibold text-xs tracking-wider">
                    {activeMetric}
                  </span>
                </div>
                <div className="px-2 sm:px-3 py-1 sm:py-1.5 rounded-full border border-foreground/10 bg-background/80 backdrop-blur-md text-[9px] sm:text-[10px] text-foreground/80">
                  F {String(currentFrameDisplay).padStart(3, "0")}/{totalFrames}
                </div>
              </div>
            )}
          </div>

          {/* Narrative Storyline Cards (Debug / Overlay Mode) */}
          {debugMode && (
            <div className="absolute inset-0 pointer-events-none flex flex-col justify-center px-4 sm:px-12 md:px-20 z-20">
              <div className="w-full max-w-xs sm:max-w-xl pointer-events-auto">
                <AnimatePresence mode="wait">
                  {chapters.map((sec, idx) => {
                    const isVisible =
                      currentProgress >= sec.range[0] && currentProgress <= sec.range[1];
                    if (!isVisible) return null;

                    const IconComponent = ICON_MAP[sec.icon];

                    return (
                      <motion.div
                        key={`narrative-${idx}`}
                        initial={{ opacity: 0, y: 35, filter: "blur(8px)" }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          filter: "blur(0px)",
                          transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
                        }}
                        exit={{
                          opacity: 0,
                          y: -30,
                          filter: "blur(8px)",
                          transition: { duration: 0.35, ease: [0.7, 0, 0.84, 0] },
                        }}
                        className="glass-panel p-4 sm:p-6 md:p-8 rounded-2xl border border-foreground/10 shadow-[0_20px_50px_rgba(0,0,0,0.6)] relative overflow-hidden"
                      >
                        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-accent to-transparent opacity-80" />

                        <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
                          <span className="inline-flex items-center gap-1.5 text-[9px] sm:text-[10px] font-mono tracking-[0.25em] text-accent uppercase">
                            <IconComponent className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                            {sec.badge}
                          </span>
                          <span className="hidden sm:inline text-[10px] font-mono text-foreground/40 tracking-wider">
                            {sec.metric}
                          </span>
                        </div>

                        <p className="text-[10px] sm:text-xs font-mono tracking-[0.2em] uppercase text-foreground/60 mb-1">
                          {sec.tagline}
                        </p>

                        <h2 className="font-serif text-lg sm:text-2xl md:text-3xl font-light text-foreground/95 leading-tight mb-2 tracking-tight">
                          {sec.headline}
                        </h2>

                        <p className="text-[10px] sm:text-xs font-mono text-accent mb-3 sm:mb-4 tracking-wider">
                          {sec.subtext}
                        </p>

                        <p className="hidden sm:block text-xs sm:text-sm text-foreground/70 font-light leading-relaxed mb-4 sm:mb-5">
                          {sec.description}
                        </p>

                        <div className="pt-3 sm:pt-4 border-t border-foreground/10 flex items-start sm:items-center justify-between text-[10px] sm:text-[11px] font-mono text-foreground/50 gap-2">
                          <span className="text-accent flex-shrink-0">
                            {scrollCanvas.elementsLabel}
                          </span>
                          <span className="italic text-foreground/75 text-right leading-tight">
                            {sec.highlight}
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* Debug Inspector Panel */}
          {debugMode && (
            <div className="absolute top-24 right-4 sm:right-12 w-44 sm:w-56 z-30 pointer-events-none">
              <div className="glass-panel rounded-xl border border-accent/30 p-3 sm:p-4 text-[10px] font-mono space-y-2 relative">
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-accent/60 to-transparent rounded-t-xl" />

                <div className="text-accent tracking-widest uppercase mb-1 font-semibold text-[9px]">
                  Debug Panel
                </div>

                <div className="flex justify-between text-foreground/60">
                  <span>Scroll</span>
                  <span className="text-foreground/90">{Math.round(currentProgress * 100)}%</span>
                </div>

                <div className="flex justify-between text-foreground/60">
                  <span>Frame</span>
                  <span className="text-foreground/90">
                    {String(currentFrameDisplay).padStart(3, "0")} / {totalFrames}
                  </span>
                </div>

                <div className="border-t border-foreground/10 pt-2 mt-1">
                  <div className="text-foreground/40 uppercase tracking-widest text-[8px] mb-1">
                    Active Chapter
                  </div>
                  {activeChapter !== -1 && chapters[activeChapter] ? (
                    <>
                      <div className="text-accent mb-0.5">
                        {chapters[activeChapter].badge}
                      </div>
                      <div className="text-foreground/70 leading-relaxed">
                        {chapters[activeChapter].tagline}
                      </div>
                      <div className="text-foreground/40 mt-1">
                        Range: {Math.round(chapters[activeChapter].range[0] * 100)}%
                        {" – "}
                        {Math.round(chapters[activeChapter].range[1] * 100)}%
                      </div>
                    </>
                  ) : (
                    <div className="text-foreground/30 italic">None</div>
                  )}
                </div>

                <div className="pt-1">
                  <div className="w-full h-1 bg-foreground/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full transition-all duration-100"
                      style={{ width: `${Math.round(currentProgress * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom HUD */}
          <div className="absolute bottom-6 sm:bottom-8 left-4 right-4 sm:left-12 sm:right-12 flex flex-row items-center justify-between gap-2 sm:gap-4 z-30 pointer-events-auto">
            {/* Chapter Jump Dots */}
            <div className="flex items-center gap-2 sm:gap-3 glass-panel px-3 sm:px-4 py-2 rounded-full border border-foreground/10">
              {chapters.map((sec, idx) => {
                const isActive =
                  currentProgress >= sec.range[0] && currentProgress <= sec.range[1];
                return (
                  <button
                    key={`dot-${idx}`}
                    onClick={() => scrollToChapter(sec.range[0])}
                    className="group flex items-center gap-1.5 sm:gap-2 py-1 focus:outline-none"
                    title={sec.headline}
                  >
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${
                        isActive
                          ? "w-6 sm:w-8 bg-accent shadow-[0_0_10px_rgb(var(--color-accent))]"
                          : "w-2 bg-foreground/20 group-hover:bg-foreground/50"
                      }`}
                    />
                    <span
                      className={`hidden lg:inline text-[9px] font-mono tracking-widest uppercase transition-colors ${
                        isActive
                          ? "text-foreground/90"
                          : "text-foreground/30 group-hover:text-foreground/60"
                      }`}
                    >
                      0{idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Scroll Indicator */}
            <motion.div
              animate={{ opacity: currentProgress < 0.05 ? 1 : 0 }}
              transition={{ duration: 0.3 }}
              className="flex items-center gap-2 text-[10px] sm:text-xs font-mono text-foreground/50 tracking-widest uppercase pointer-events-none"
            >
              <span className="hidden sm:inline">{scrollCanvas.bottomScrollHint}</span>
              <ChevronDown className="w-4 h-4 text-accent animate-bounce" />
            </motion.div>

            {/* Progress Percentage (Debug Mode) */}
            {debugMode && (
              <div className="text-[10px] sm:text-xs font-mono text-foreground/40 tracking-wider">
                <span className="text-accent font-semibold">
                  {Math.round(currentProgress * 100)}%
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { UserSecurityEventType } from "@/lib/types";
import { trackWatched } from "@/lib/watch-limit";

declare global {
  interface Window {
    YT: {
      Player: new (
        element: HTMLElement,
        config: {
          videoId: string;
          host?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onStateChange?: (event: { data: number }) => void;
            onReady?: () => void;
          };
        },
      ) => YTPlayer;
      PlayerState: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayer {
  destroy: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
}

interface VideoPlayerProps {
  videoId?: string;
  secureUrl?: string;
  watermarkText?: string;
  onSecurityEvent?: (
    eventType: UserSecurityEventType,
    context?: Record<string, unknown>,
  ) => void;
  onComplete?: () => void;
  onProgress?: (percent: number) => void;
  /** While true the viewer cannot skip past the furthest point they have watched. */
  lockSeek?: boolean;
  watchedPercent?: number;
}

let apiReadyPromise: Promise<void> | null = null;

function loadYouTubeAPI(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (apiReadyPromise) return apiReadyPromise;

  apiReadyPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (existing) {
      window.onYouTubeIframeAPIReady = () => resolve();
      return;
    }

    window.onYouTubeIframeAPIReady = () => resolve();
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    document.body.appendChild(script);
  });

  return apiReadyPromise;
}

function isMobileViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 768px)").matches;
}

function isIOSDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export default function VideoPlayer({
  videoId,
  secureUrl,
  watermarkText,
  onSecurityEvent,
  onComplete,
  onProgress,
  lockSeek = false,
  watchedPercent = 0,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const nativeVideoRef = useRef<HTMLVideoElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef<VideoPlayerProps["onComplete"]>(onComplete);
  const onProgressRef = useRef<VideoPlayerProps["onProgress"]>(onProgress);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [captureBlocked, setCaptureBlocked] = useState(false);
  const [isViewportFullscreen, setIsViewportFullscreen] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const captureTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playerRootRef = useRef<HTMLDivElement>(null);
  const isPlayingRef = useRef(false);
  const onSecurityEventRef = useRef(onSecurityEvent);
  const lastBlockAtRef = useRef(0);
  const furthestRef = useRef(watchedPercent);
  const lockSeekRef = useRef(lockSeek);

  const formatTime = useCallback((seconds: number) => {
    const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }, []);

  useEffect(() => {
    lockSeekRef.current = lockSeek;
  }, [lockSeek]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    onSecurityEventRef.current = onSecurityEvent;
  }, [onSecurityEvent]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    if (isPlaying) {
      playerRootRef.current?.focus({ preventScroll: true });
    }
  }, [isPlaying]);

  const handleComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current?.();
  }, []);

  /** Returns the time to rewind to when `current` was skipped to, otherwise null. */
  const skippedTo = useCallback((current: number, total: number) => {
    if (!(total > 0)) return null;
    const result = trackWatched(current, total, furthestRef.current);
    if (lockSeekRef.current && result.rewindTo !== null) return result.rewindTo;
    furthestRef.current = Math.max(furthestRef.current, (current / total) * 100);
    return null;
  }, []);

  useEffect(() => {
    if (secureUrl) return;
    completedRef.current = false;
    let mounted = true;

    async function initPlayer() {
      if (!videoId) return;
      await loadYouTubeAPI();
      if (!mounted || !containerRef.current || !window.YT?.Player) return;

      playerRef.current?.destroy();
      containerRef.current.innerHTML = "";

      playerRef.current = new window.YT.Player(containerRef.current, {
        videoId,
        host: "https://www.youtube-nocookie.com",
        playerVars: {
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          cc_load_policy: 0,
          loop: 1,
          playlist: videoId,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onStateChange: (event) => {
            setIsPlaying(event.data === window.YT.PlayerState.PLAYING);
            if (event.data === window.YT.PlayerState.ENDED && playerRef.current) {
              const total = playerRef.current.getDuration();
              const rewindTo = skippedTo(total, total);
              if (rewindTo === null) handleComplete();
              else playerRef.current.seekTo(rewindTo, true);
            }
          },
          onReady: () => {
            if (!playerRef.current) return;
            setDuration(playerRef.current.getDuration() || 0);

            if (progressIntervalRef.current) {
              clearInterval(progressIntervalRef.current);
            }
            let ticks = 0;
            progressIntervalRef.current = setInterval(() => {
              if (!playerRef.current) return;
              const current = playerRef.current.getCurrentTime();
              const duration = playerRef.current.getDuration();
              setCurrentTime(current || 0);
              setDuration(duration || 0);
              if (duration > 0) {
                const rewindTo = skippedTo(current, duration);
                if (rewindTo !== null) {
                  playerRef.current.seekTo(rewindTo, true);
                  return;
                }
                const percent = (current / duration) * 100;
                if (++ticks % 5 === 0) onProgressRef.current?.(percent);
                if (percent >= 90) {
                  handleComplete();
                }
              }
            }, 1000);
          },
        },
      });
    }

    initPlayer();

    return () => {
      mounted = false;
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [videoId, secureUrl, handleComplete, skippedTo]);

  useEffect(() => {
    if (!secureUrl) return;
    completedRef.current = false;
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);

    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }

    let ticks = 0;
    progressIntervalRef.current = setInterval(() => {
      const video = nativeVideoRef.current;
      if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
      const current = video.currentTime;
      const total = video.duration;
      setCurrentTime(current);
      setDuration(total);
      const rewindTo = skippedTo(current, total);
      if (rewindTo !== null) {
        video.currentTime = rewindTo;
        return;
      }
      const percent = (current / total) * 100;
      if (++ticks % 5 === 0) onProgressRef.current?.(percent);
      if (percent >= 90) {
        handleComplete();
      }
    }, 1000);

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    };
  }, [secureUrl, handleComplete, skippedTo]);

  const handleTogglePlay = useCallback(() => {
    if (secureUrl) {
      const video = nativeVideoRef.current;
      if (!video) return;
      if (video.paused) {
        void video.play();
      } else {
        video.pause();
      }
      return;
    }
    if (!playerRef.current || !window.YT?.PlayerState) return;
    const state = playerRef.current.getPlayerState();
    if (state === window.YT.PlayerState.PLAYING) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  }, [secureUrl]);

  const exitAllFullscreen = useCallback(async () => {
    setIsViewportFullscreen(false);
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    }
  }, []);

  const enterViewportFullscreen = useCallback(() => {
    setIsViewportFullscreen(true);
  }, []);

  const handleFullscreen = useCallback(async () => {
    if (isViewportFullscreen || document.fullscreenElement) {
      await exitAllFullscreen();
      return;
    }

    const root = playerRootRef.current;
    if (!root) return;

    const mobile = isMobileViewport();

    // iOS uploaded video: use the system video fullscreen when available.
    if (secureUrl && nativeVideoRef.current && isIOSDevice()) {
      const video = nativeVideoRef.current as HTMLVideoElement & {
        webkitEnterFullscreen?: () => void;
      };
      if (typeof video.webkitEnterFullscreen === "function") {
        video.webkitEnterFullscreen();
        return;
      }
    }

    // Desktop / Android: try the Fullscreen API on the player shell first.
    if (!mobile) {
      const el = root as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      const request =
        el.requestFullscreen?.bind(el) ?? el.webkitRequestFullscreen?.bind(el);
      try {
        await request?.();
        if (document.fullscreenElement) return;
      } catch {
        /* fall through */
      }

      const iframe = containerRef.current?.querySelector("iframe");
      if (iframe?.requestFullscreen) {
        try {
          await iframe.requestFullscreen();
          return;
        } catch {
          /* fall through */
        }
      }
    }

    // Mobile (especially YouTube on iOS): lock the player to the viewport.
    enterViewportFullscreen();
  }, [
    secureUrl,
    isViewportFullscreen,
    exitAllFullscreen,
    enterViewportFullscreen,
  ]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!isViewportFullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isViewportFullscreen]);

  const blockEvent = useCallback((event: React.SyntheticEvent) => {
    event.preventDefault();
  }, []);

  const triggerCaptureBlock = useCallback(
    (eventType: UserSecurityEventType, context?: Record<string, unknown>) => {
      const now = Date.now();
      if (now - lastBlockAtRef.current < 1500) return;
      lastBlockAtRef.current = now;

      setCaptureBlocked(true);
      if (secureUrl) {
        nativeVideoRef.current?.pause();
      } else {
        playerRef.current?.pauseVideo();
      }
      if (captureTimeoutRef.current) {
        clearTimeout(captureTimeoutRef.current);
      }
      captureTimeoutRef.current = setTimeout(() => {
        setCaptureBlocked(false);
      }, 8000);
      onSecurityEventRef.current?.(eventType, context);
    },
    [secureUrl],
  );

  useEffect(() => {
    const video = nativeVideoRef.current;
    if (!video || !secureUrl) return;

    const handleVideoPictureInPicture = () => {
      triggerCaptureBlock("screen_record_suspected", { reason: "video_picture_in_picture" });
    };

    video.addEventListener("enterpictureinpicture", handleVideoPictureInPicture);
    return () => {
      video.removeEventListener("enterpictureinpicture", handleVideoPictureInPicture);
    };
  }, [secureUrl, triggerCaptureBlock]);

  useEffect(() => {
    if (!isPlaying) return;
    const focusRoot = () => {
      playerRootRef.current?.focus({ preventScroll: true });
    };
    focusRoot();
    const focusInterval = setInterval(focusRoot, 2000);
    return () => clearInterval(focusInterval);
  }, [isPlaying]);

  useEffect(() => {
    const shouldBlockCaptureShortcut = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const code = event.code.toLowerCase();
      const printLikeKey =
        key === "printscreen" ||
        key === "snapshot" ||
        code === "printscreen" ||
        event.keyCode === 44;
      const macShot = event.metaKey && event.shiftKey && ["3", "4", "5"].includes(key);
      const windowsSnip =
        event.shiftKey &&
        (key === "s" || code === "keys") &&
        (event.metaKey || event.ctrlKey);
      const altPrint = event.altKey && printLikeKey;
      return printLikeKey || macShot || windowsSnip || altPrint;
    };

    const handleCaptureShortcut = (event: KeyboardEvent) => {
      if (!shouldBlockCaptureShortcut(event)) return;
      event.preventDefault();
      event.stopPropagation();
      triggerCaptureBlock("screenshot_attempt", {
        key: event.key,
        code: event.code,
        altKey: event.altKey,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
      });
    };

    const handleVisibility = () => {
      if (!document.hidden) return;
      if (isPlayingRef.current) {
        triggerCaptureBlock("screen_record_suspected", { reason: "visibility_hidden" });
        return;
      }
      onSecurityEventRef.current?.("visibility_hidden");
    };

    const handleBlur = () => {
      if (!isPlayingRef.current || document.hidden) return;
      triggerCaptureBlock("screen_record_suspected", { reason: "window_blur" });
    };

    const handlePictureInPicture = () => {
      if (!document.pictureInPictureElement) return;
      triggerCaptureBlock("screen_record_suspected", { reason: "picture_in_picture" });
    };

    const captureOpts: AddEventListenerOptions = { capture: true };
    document.addEventListener("keydown", handleCaptureShortcut, captureOpts);
    document.addEventListener("keyup", handleCaptureShortcut, captureOpts);
    window.addEventListener("keydown", handleCaptureShortcut, captureOpts);
    window.addEventListener("keyup", handleCaptureShortcut, captureOpts);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("enterpictureinpicture", handlePictureInPicture);
    document.addEventListener("leavepictureinpicture", handlePictureInPicture);

    return () => {
      document.removeEventListener("keydown", handleCaptureShortcut, captureOpts);
      document.removeEventListener("keyup", handleCaptureShortcut, captureOpts);
      window.removeEventListener("keydown", handleCaptureShortcut, captureOpts);
      window.removeEventListener("keyup", handleCaptureShortcut, captureOpts);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("enterpictureinpicture", handlePictureInPicture);
      document.removeEventListener("leavepictureinpicture", handlePictureInPicture);
      if (captureTimeoutRef.current) {
        clearTimeout(captureTimeoutRef.current);
        captureTimeoutRef.current = null;
      }
    };
  }, [triggerCaptureBlock]);

  const handleKeyDownCapture = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    const key = event.key.toLowerCase();
    const code = event.nativeEvent.code.toLowerCase();
    const printLikeKey =
      key === "printscreen" ||
      key === "snapshot" ||
      code === "printscreen" ||
      event.nativeEvent.keyCode === 44;
    const macShot = event.metaKey && event.shiftKey && ["3", "4", "5"].includes(key);
    const windowsSnip =
      event.shiftKey &&
      (key === "s" || code === "keys") &&
      (event.metaKey || event.ctrlKey);
    const altPrint = event.altKey && printLikeKey;
    if (printLikeKey || macShot || windowsSnip || altPrint) {
      event.preventDefault();
      triggerCaptureBlock("screenshot_attempt", {
        key: event.key,
        code: event.nativeEvent.code,
        altKey: event.altKey,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
      });
      return;
    }

    const isCtrlOrMeta = event.ctrlKey || event.metaKey;
    if (!isCtrlOrMeta) return;

    if (key === "c" || key === "x" || key === "u" || key === "s") {
      event.preventDefault();
    }
  }, [triggerCaptureBlock]);

  const handleSeek = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    let nextTime = Number(event.target.value);
    if (!Number.isFinite(nextTime)) return;
    // Count what has played since the last tick before clamping.
    const clamp = (playedTo: number, total: number) => {
      if (!lockSeekRef.current || !(total > 0)) return nextTime;
      skippedTo(playedTo, total);
      return Math.min(nextTime, (furthestRef.current / 100) * total);
    };

    if (secureUrl) {
      const video = nativeVideoRef.current;
      if (!video) return;
      nextTime = clamp(video.currentTime, video.duration);
      video.currentTime = nextTime;
    } else {
      const player = playerRef.current;
      if (!player) return;
      nextTime = clamp(player.getCurrentTime(), player.getDuration());
      player.seekTo(nextTime, true);
    }
    setCurrentTime(nextTime);
  }, [secureUrl, skippedTo]);

  const isFullscreenActive = isViewportFullscreen || isNativeFullscreen;

  return (
    <div
      ref={playerRootRef}
      className={`video-player-root relative h-full w-full select-none outline-none ${
        isViewportFullscreen ? "video-player-root--viewport-fullscreen" : ""
      }`}
      onContextMenu={blockEvent}
      onCopy={blockEvent}
      onCut={blockEvent}
      onDragStart={blockEvent}
      onKeyDownCapture={handleKeyDownCapture}
      tabIndex={-1}
    >
      <div className="video-player-media h-full w-full">
        {secureUrl ? (
          <video
            ref={nativeVideoRef}
            className="h-full w-full object-contain"
            controls={false}
            controlsList="nodownload noplaybackrate noremoteplayback"
            disablePictureInPicture
            onEnded={(event) => {
              const video = event.currentTarget;
              const rewindTo = skippedTo(video.duration, video.duration);
              if (rewindTo === null) handleComplete();
              else video.currentTime = rewindTo;
            }}
            onSeeking={(event) => {
              const video = event.currentTarget;
              const rewindTo = skippedTo(video.currentTime, video.duration);
              if (rewindTo !== null) video.currentTime = rewindTo;
            }}
            onLoadedMetadata={(event) => {
              setDuration(event.currentTarget.duration || 0);
            }}
            onPause={() => setIsPlaying(false)}
            onPlay={() => {
              setIsPlaying(true);
              playerRootRef.current?.focus({ preventScroll: true });
            }}
            playsInline
            src={secureUrl}
          />
        ) : (
          <div ref={containerRef} className="h-full w-full [&>iframe]:h-full [&>iframe]:w-full" />
        )}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[6] flex items-center justify-center overflow-hidden"
      >
        <div
          className="rotate-[-24deg] text-xl font-bold tracking-[0.25em] text-white/30"
        >
          {(watermarkText || "ONE TRADERS SECURED CONTENT") + " • "}
          {(watermarkText || "ONE TRADERS SECURED CONTENT") + " • "}
          {(watermarkText || "ONE TRADERS SECURED CONTENT")}
        </div>
      </div>
      {captureBlocked && (
        <div className="absolute inset-0 z-[30] flex items-center justify-center bg-black">
          <span className="text-sm font-semibold tracking-wider text-white/80">
            Screen capture blocked by ONETRADERS
          </span>
        </div>
      )}
      <div className="absolute inset-0 z-[5]" aria-hidden="true" />
      <div className="video-player-controls absolute inset-x-2 bottom-2 z-10 flex items-center gap-2 rounded-lg bg-black/60 px-3 py-1.5 sm:inset-x-4 sm:bottom-4 sm:gap-3 sm:py-2 text-white backdrop-blur-sm">
        <span className="shrink-0 whitespace-nowrap text-xs tabular-nums">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
        <input
          aria-label="Video progress"
          className="h-1 min-w-0 flex-1 cursor-pointer accent-red-500"
          max={duration || 0}
          min={0}
          onChange={handleSeek}
          step={1}
          type="range"
          value={Math.min(currentTime, duration || 0)}
        />
        <button
          aria-label={isPlaying ? "Pause video" : "Play video"}
          className="flex shrink-0 rounded-full bg-black/40 p-2 text-white hover:bg-black/70"
          onClick={handleTogglePlay}
          type="button"
        >
          <span className="material-symbols-outlined text-[20px]">
            {isPlaying ? "pause" : "play_arrow"}
          </span>
        </button>
        <button
          aria-label="Toggle fullscreen"
          className="flex shrink-0 rounded-full bg-black/40 p-2 text-white hover:bg-black/70"
          onClick={handleFullscreen}
          type="button"
        >
          <span className="material-symbols-outlined text-[20px]">
            {isFullscreenActive ? "fullscreen_exit" : "fullscreen"}
          </span>
        </button>
      </div>
    </div>
  );
}

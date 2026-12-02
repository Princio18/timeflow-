import { useCallback, useEffect, useRef } from "react";

const VIDEO_SRC = "/videos/clock_landscape.mp4";

export default function BackgroundVideo({ src = VIDEO_SRC, videoRef }) {
  const localRef = useRef(null);
  const resolvedRef = videoRef ?? localRef;

  const ensurePlaying = useCallback(() => {
    const video = resolvedRef.current;
    if (!video || !video.isConnected) return;

    const attempt = video.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(() => {});
    }
  }, [resolvedRef]);

  useEffect(() => {
    ensurePlaying();

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") ensurePlaying();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [ensurePlaying]);

  return (
    <video
      ref={resolvedRef}
      src={src}
      className="pointer-events-none h-full w-full object-contain"
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      disableRemotePlayback
      controlsList="nodownload noplaybackrate nofullscreen"
      tabIndex={-1}
      aria-hidden="true"
      onPause={ensurePlaying}
      onContextMenu={(event) => event.preventDefault()}
    />
  );
}

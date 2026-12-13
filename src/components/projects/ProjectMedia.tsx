import React, { useEffect, useRef } from "react";
import type { Project } from "../../content/projects";

const VIDEO_PATTERN = /\.(mp4|webm|ogg|mov)$/i;
/** Fraction of a showcase video that must be on screen before it plays. */
const PLAY_VISIBILITY_THRESHOLD = 0.35;

interface ProjectMediaProps {
  project: Project;
  /**
   * "visible" plays a video only while it is on screen (showcase screens);
   * "always" autoplays (overlay).
   */
  playback: "visible" | "always";
}

/**
 * A project's preview: a muted looping video for video files, otherwise an
 * image. Showcase videos pause off screen so only nearby screens decode.
 */
const ProjectMedia: React.FC<ProjectMediaProps> = ({ project, playback }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const isVideo = VIDEO_PATTERN.test(project.image);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || playback !== "visible") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Autoplay can be refused (e.g. data saver); the poster frame remains
          video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      },
      { threshold: PLAY_VISIBILITY_THRESHOLD },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [playback]);

  if (isVideo) {
    return (
      <video
        ref={videoRef}
        className="project-media"
        src={project.image}
        muted
        loop
        playsInline
        preload="metadata"
        autoPlay={playback === "always"}
        aria-hidden="true"
      />
    );
  }

  return (
    <img
      className="project-media"
      src={project.image}
      alt=""
      draggable={false}
      loading="lazy"
    />
  );
};

export default ProjectMedia;

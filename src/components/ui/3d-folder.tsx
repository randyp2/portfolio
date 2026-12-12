"use client"

import { useState, useRef, useCallback, useEffect, useLayoutEffect, forwardRef } from "react"
import { cn } from "@/lib/utils"
import { X, ExternalLink, ChevronLeft, ChevronRight, FileText, Play } from "lucide-react"
import type React from "react"
import { useWorldStore } from "@/state/useWorldStore"
import type { Project } from "@/content/projects"

// Helper to detect if media is a video file
const isVideoFile = (url: string): boolean => {
  const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov']
  return videoExtensions.some(ext => url.toLowerCase().endsWith(ext))
}

interface AnimatedFolderProps {
  title: string
  projects: readonly Project[]
  className?: string
  collisionTrigger?: number  // Changes for each new physics impact
  isDisabled?: boolean   // Disable folder interaction (shows "0 projects")
}

export const AnimatedFolder = forwardRef<HTMLDivElement, AnimatedFolderProps>(
  function AnimatedFolder({ title, projects, className, collisionTrigger, isDisabled }, ref) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null)
  const [hiddenCardId, setHiddenCardId] = useState<string | null>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])

  // A collision opens the folder. Later user toggles do not retrigger this effect.
  useEffect(() => {
    if (collisionTrigger !== undefined && !isDisabled) {
      setIsOpen(true)
    }
  }, [collisionTrigger, isDisabled])

  const setLightboxOpen = useWorldStore((state) => state.setLightboxOpen)

  const handleProjectClick = (project: Project, index: number) => {
    const cardEl = cardRefs.current[index]
    let rect: DOMRect | null = null
    if (cardEl) {
      rect = cardEl.getBoundingClientRect()
    }
    setSourceRect(rect)
    setSelectedIndex(index)
    setHiddenCardId(project.id)
    setLightboxOpen(true)  // Disable ball dragging
  }

  const handleCloseLightbox = () => {
    setSelectedIndex(null)
    setSourceRect(null)
    setLightboxOpen(false)  // Re-enable ball dragging
  }

  const handleCloseComplete = () => {
    setHiddenCardId(null)
  }

  const handleNavigate = (newIndex: number) => {
    setSelectedIndex(newIndex)
    setHiddenCardId(projects[newIndex]?.id || null)
  }

  return (
    <>
      <div
        className={cn(
          "project-folder-shell group",
          isOpen && "is-open",
          isDisabled && "is-disabled",
          className,
        )}
        onClick={() => {
          if (!isDisabled) setIsOpen((currentIsOpen) => !currentIsOpen)
        }}
        style={{
          perspective: "700px",
        }}
      >
        <div className="project-folder-stage">
          {/* Folder back layer - z-index 10 */}
          <div
            className="project-folder-layer project-folder-back"
            style={{
              transformOrigin: "bottom center",
              transform: isOpen
                ? "translate(-50%, -50%) translateY(-4px) rotateX(-18deg)"
                : "translate(-50%, -50%) rotateX(0deg)",
              transition: "transform 240ms cubic-bezier(0.16, 1, 0.3, 1)",
              zIndex: 10,
            }}
          />

          {/* Folder tab - z-index 10 */}
          <div
            className="project-folder-tab"
            style={{
              transformOrigin: "bottom center",
              transform: isOpen
                ? "translateY(-3px) rotateX(-24deg)"
                : "rotateX(0deg)",
              transition: "transform 240ms cubic-bezier(0.16, 1, 0.3, 1)",
              zIndex: 10,
            }}
          />

          {/* Project cards - z-index 20, between back and front */}
          <div
            className="absolute"
            style={{
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              zIndex: 20,
            }}
          >
            {projects.map((project, index) => (
              <ProjectCard
                key={project.id}
                ref={(el) => {
                  cardRefs.current[index] = el
                }}
                image={project.image}
                title={project.title}
                delay={index * 40}
                isVisible={isOpen}
                index={index}
                totalProjects={projects.length}
                onClick={() => handleProjectClick(project, index)}
                isSelected={hiddenCardId === project.id}
              />
            ))}
          </div>

          {/* Folder front layer - z-index 30 */}
          <div
            ref={ref}
            className="project-folder-layer project-folder-front"
            style={{
              transformOrigin: "bottom center",
              transform: isOpen
                ? "translate(-50%, -50%) translateY(14px) rotateX(28deg)"
                : "translate(-50%, -50%) translateY(5px) rotateX(0deg)",
              transition: "transform 240ms cubic-bezier(0.16, 1, 0.3, 1)",
              zIndex: 30,
            }}
          />
        </div>

        {/* Folder title */}
        <h3
          className="project-folder-title"
          style={{
            transform: isOpen ? "translateY(4px)" : "translateY(0)",
          }}
        >
          {title}
        </h3>

        {/* Project count */}
        <p
          className="project-folder-count"
          style={{
            opacity: isOpen ? 0.7 : 1,
          }}
        >
          {isDisabled ? "0 projects" : `${projects.length} projects`}
        </p>

        {/* Collision hint - visual indicator (hidden when disabled) */}
        {!isDisabled && (
          <div
            className="project-folder-collision-hint"
            style={{
              opacity: 1,
              transform: isOpen ? "translateX(-50%) translateY(6px)" : "translateX(-50%) translateY(0)",
            }}
          >
            <span
              className={cn(
                "project-folder-hint-arrow",
                isOpen && "is-close",
              )}
            >
              {isOpen ? "×" : "↑"}
            </span>
            <span className="project-folder-hint-pixel" />
            <span className="project-folder-hint-copy">
              {isOpen ? "Click to close" : "Hit to open"}
            </span>
          </div>
        )}
      </div>

      <ImageLightbox
        projects={projects}
        currentIndex={selectedIndex ?? 0}
        isOpen={selectedIndex !== null}
        onClose={handleCloseLightbox}
        sourceRect={sourceRect}
        onCloseComplete={handleCloseComplete}
        onNavigate={handleNavigate}
      />
    </>
  )
})

interface ImageLightboxProps {
  projects: readonly Project[]
  currentIndex: number
  isOpen: boolean
  onClose: () => void
  sourceRect: DOMRect | null
  onCloseComplete?: () => void
  onNavigate: (index: number) => void
}

function ImageLightbox({
  projects,
  currentIndex,
  isOpen,
  onClose,
  sourceRect,
  onCloseComplete,
  onNavigate,
}: ImageLightboxProps) {
  const [animationPhase, setAnimationPhase] = useState<"initial" | "animating" | "complete">("initial")
  const [isClosing, setIsClosing] = useState(false)
  const [internalIndex, setInternalIndex] = useState(currentIndex)
  const [isSliding, setIsSliding] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const totalProjects = projects.length
  const hasNext = internalIndex < totalProjects - 1
  const hasPrev = internalIndex > 0

  const currentProject = projects[internalIndex]
  const readMoreLinks =
    currentProject?.links.filter(
      (link) => link.includeInReadMore !== false,
    ) ?? []
  const cardLinks =
    currentProject?.links.filter((link) => link.includeOnCard) ?? []

  useEffect(() => {
    if (isOpen && currentIndex !== internalIndex && !isSliding) {
      setIsSliding(true)

      const timer = setTimeout(() => {
        setInternalIndex(currentIndex)
        setIsSliding(false)
      }, 400)

      return () => clearTimeout(timer)
    }
  }, [currentIndex, isOpen])

  useEffect(() => {
    if (isOpen) {
      setInternalIndex(currentIndex)
      setIsSliding(false)
      setShowDetails(false)
    }
  }, [isOpen, currentIndex])

  const navigateNext = useCallback(() => {
    if (internalIndex >= totalProjects - 1 || isSliding) return
    onNavigate(internalIndex + 1)
  }, [internalIndex, totalProjects, isSliding, onNavigate])

  const navigatePrev = useCallback(() => {
    if (internalIndex <= 0 || isSliding) return
    onNavigate(internalIndex - 1)
  }, [internalIndex, isSliding, onNavigate])

  const handleClose = useCallback(() => {
    setIsClosing(true)
    onClose()
    setTimeout(() => {
      setIsClosing(false)
      setAnimationPhase("initial")
      onCloseComplete?.()
    }, 400)
  }, [onClose, onCloseComplete])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return
      if (e.key === "Escape") handleClose()
      if (e.key === "ArrowRight") navigateNext()
      if (e.key === "ArrowLeft") navigatePrev()
    }

    window.addEventListener("keydown", handleKeyDown)
    if (isOpen) {
      document.body.style.overflow = "hidden"
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = ""
    }
  }, [isOpen, handleClose, navigateNext, navigatePrev])

  useLayoutEffect(() => {
    if (isOpen) {
      setAnimationPhase("initial")
      setIsClosing(false)
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimationPhase("animating")
        })
      })
      const timer = setTimeout(() => {
        setAnimationPhase("complete")
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [isOpen, sourceRect])

  const handleDotClick = (idx: number) => {
    if (isSliding || idx === internalIndex) return
    onNavigate(idx)
  }

  if (!isOpen || !currentProject) return null

  const getInitialStyles = (): React.CSSProperties => {
    if (!sourceRect) return {}

    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const targetWidth = Math.min(768, viewportWidth - 64)
    const targetHeight = Math.min(viewportHeight * 0.85, 600)

    const targetX = (viewportWidth - targetWidth) / 2
    const targetY = (viewportHeight - targetHeight) / 2

    const scaleX = sourceRect.width / targetWidth
    const scaleY = sourceRect.height / targetHeight
    const scale = Math.max(scaleX, scaleY)

    const translateX = sourceRect.left + sourceRect.width / 2 - (targetX + targetWidth / 2)
    const translateY = sourceRect.top + sourceRect.height / 2 - (targetY + targetHeight / 2)

    return {
      transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
      opacity: 1,
    }
  }

  const getFinalStyles = (): React.CSSProperties => {
    return {
      transform: "translate(0, 0) scale(1)",
      opacity: 1,
    }
  }

  // If no sourceRect, skip initial animation and go straight to final position
  const currentStyles = (animationPhase === "initial" && !isClosing && sourceRect)
    ? getInitialStyles()
    : getFinalStyles()

  return (
    <div
      className={cn("fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 pointer-events-none")}
      style={{
        opacity: isClosing ? 0 : 1,
        transition: "opacity 400ms cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {/* Background overlay removed - no color change */}
      {/* Click handler moved to image container below */}


      <div
        ref={containerRef}
        className="relative z-10 w-full max-w-3xl pointer-events-auto"
        style={{
          ...currentStyles,
          transform: isClosing ? "translate(0, 0) scale(0.95)" : currentStyles.transform,
          transition:
            animationPhase === "initial" && !isClosing
              ? "none"
              : "transform 400ms cubic-bezier(0.16, 1, 0.3, 1), opacity 400ms ease-out",
          transformOrigin: "center center",
        }}
      >
        <div
          className={cn("relative overflow-hidden", "bg-background", "ring-1 ring-primary/30", "shadow-2xl")}
          style={{
            borderRadius: animationPhase === "initial" && !isClosing ? "8px" : "16px",
            transition: "border-radius 500ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          <div className="project-lightbox-media relative overflow-hidden">
            {showDetails ? (
              <article
                className="project-lightbox-detail"
                aria-label={`${currentProject.title} project details`}
              >
                <header>
                  <span className="project-lightbox-detail-path">
                    project://{currentProject.id}/readme
                  </span>
                  <h4>{currentProject.title}</h4>
                  <p className="project-lightbox-detail-summary">
                    {currentProject.description}
                  </p>
                </header>

                <div className="project-lightbox-detail-copy">
                  <p>{currentProject.details}</p>
                </div>

                {readMoreLinks.length > 0 ? (
                  <footer className="project-lightbox-detail-resources">
                    <span>Explore further</span>
                    <nav
                      className="project-lightbox-detail-links"
                      aria-label={`${currentProject.title} links`}
                    >
                      {readMoreLinks.map((link) => (
                        <a
                          key={`${link.label}-${link.href}`}
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span>{link.label}</span>
                          <ExternalLink aria-hidden="true" />
                        </a>
                      ))}
                    </nav>
                  </footer>
                ) : null}
              </article>
            ) : (
              <div
                className="flex transition-transform duration-400 ease-out"
                style={{
                  transform: `translateX(-${internalIndex * 100}%)`,
                  transition: isSliding ? "transform 400ms cubic-bezier(0.32, 0.72, 0, 1)" : "none",
                }}
              >
                {projects.map((project) => (
                  project.embedUrl ? (
                    <iframe
                      key={project.id}
                      src={project.embedUrl}
                      title={`${project.title} video`}
                      className="aspect-video w-full flex-shrink-0 bg-black"
                      style={{ minWidth: "100%" }}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      loading="lazy"
                      allowFullScreen
                    />
                  ) : isVideoFile(project.image) ? (
                    <video
                      key={project.id}
                      src={project.image}
                      className="w-full h-auto max-h-[70vh] object-contain bg-background flex-shrink-0"
                      style={{ minWidth: "100%" }}
                      onClick={(e) => e.stopPropagation()}
                      autoPlay
                      loop
                      muted
                      playsInline
                    />
                  ) : (
                    <img
                      key={project.id}
                      src={project.image || "/placeholder.svg"}
                      alt={project.title}
                      className="w-full h-auto max-h-[70vh] object-contain bg-background flex-shrink-0"
                      style={{ minWidth: "100%" }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  )
                ))}
              </div>
            )}

            {/* Close button - top right of image */}
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleClose()
              }}
              className={cn(
                "absolute top-3 right-3 z-50",
                "w-10 h-10 flex items-center justify-center",
                "rounded-full bg-black/60 backdrop-blur-md",
                "border border-white/20",
                "text-white hover:bg-black/80",
                "transition-all duration-300 ease-out hover:scale-110 active:scale-95",
              )}
              style={{
                opacity: animationPhase === "complete" && !isClosing ? 1 : 0,
                transform: animationPhase === "complete" && !isClosing ? "translateY(0)" : "translateY(-10px)",
                transition: "opacity 300ms ease-out, transform 300ms ease-out",
              }}
            >
              <X className="w-5 h-5" strokeWidth={2.5} />
            </button>

            {/* Previous button - left side of image */}
            <button
              onClick={(e) => {
                e.stopPropagation()
                navigatePrev()
              }}
              disabled={!hasPrev || isSliding || showDetails}
              className={cn(
                "absolute left-3 top-1/2 -translate-y-1/2 z-50",
                "w-12 h-12 flex items-center justify-center",
                "rounded-full bg-black/60 backdrop-blur-md",
                "border border-white/20",
                "text-white hover:bg-black/80",
                "transition-all duration-300 ease-out hover:scale-110 active:scale-95",
                "disabled:opacity-0 disabled:pointer-events-none",
              )}
              style={{
                opacity: animationPhase === "complete" && !isClosing && hasPrev && !showDetails ? 1 : 0,
                transition: "opacity 300ms ease-out 150ms",
              }}
            >
              <ChevronLeft className="w-6 h-6" strokeWidth={2.5} />
            </button>

            {/* Next button - right side of image */}
            <button
              onClick={(e) => {
                e.stopPropagation()
                navigateNext()
              }}
              disabled={!hasNext || isSliding || showDetails}
              className={cn(
                "absolute right-3 top-1/2 -translate-y-1/2 z-50",
                "w-12 h-12 flex items-center justify-center",
                "rounded-full bg-black/60 backdrop-blur-md",
                "border border-white/20",
                "text-white hover:bg-black/80",
                "transition-all duration-300 ease-out hover:scale-110 active:scale-95",
                "disabled:opacity-0 disabled:pointer-events-none",
              )}
              style={{
                opacity: animationPhase === "complete" && !isClosing && hasNext && !showDetails ? 1 : 0,
                transition: "opacity 300ms ease-out 150ms",
              }}
            >
              <ChevronRight className="w-6 h-6" strokeWidth={2.5} />
            </button>

            {/* Subtle vignette effect */}
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-card/20 via-transparent to-card/10" />
          </div>

          <div
            className={cn("px-6 py-5", "bg-background", "border-t border-zinc-800")}
            style={{
              opacity: animationPhase === "complete" && !isClosing ? 1 : 0,
              transform: animationPhase === "complete" && !isClosing ? "translateY(0)" : "translateY(20px)",
              transition: "opacity 300ms ease-out 100ms, transform 300ms ease-out 100ms",
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-semibold text-white tracking-tight truncate">
                    {currentProject?.title}
                  </h3>
                  {currentProject?.status && (
                    <span
                      className={cn(
                        "px-2 py-0.5 text-xs font-medium rounded-full whitespace-nowrap",
                        currentProject.status === "Finished" ||
                          currentProject.status === "Current Internship" ||
                          currentProject.status === "1st Place"
                          ? "bg-primary/20 text-primary border border-primary/30"
                          : currentProject.status === "In Development"
                          ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                          : "bg-zinc-500/20 text-zinc-400 border border-zinc-500/30"
                      )}
                    >
                      {currentProject.status}
                    </span>
                  )}
                </div>
                {currentProject?.description && (
                  <p className="text-sm text-zinc-400 mt-1 line-clamp-2">
                    {currentProject.description}
                  </p>
                )}
                {currentProject?.tags && currentProject.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {currentProject.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 text-xs font-medium bg-zinc-800 text-zinc-300 rounded border border-zinc-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-3 mt-2">
                  <div className="flex items-center gap-1.5">
                    {projects.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleDotClick(idx)}
                        aria-label={`Show ${projects[idx].title}`}
                        className={cn(
                          "w-2 h-2 rounded-full transition-all duration-300",
                          idx === internalIndex
                            ? "bg-white scale-110"
                            : "bg-zinc-600 hover:bg-zinc-500",
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-shrink-0 flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  aria-pressed={showDetails}
                  onClick={(event) => {
                    event.stopPropagation()
                    setShowDetails((currentValue) => !currentValue)
                  }}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2",
                    "text-sm font-medium text-[var(--terminal-green)]",
                    "bg-background hover:bg-secondary",
                    "rounded-lg border border-[var(--terminal-line-strong)]",
                    "transition-colors duration-150",
                  )}
                >
                  {showDetails ? (
                    <Play className="w-3.5 h-3.5" />
                  ) : (
                    <FileText className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {showDetails ? "View media" : "Read more"}
                  </span>
                </button>

                {cardLinks.map((link) => (
                  <a
                    key={`${link.label}-${link.href}`}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "flex items-center gap-2 px-4 py-2",
                      "text-sm font-medium text-[var(--terminal-green)]",
                      "bg-background hover:bg-secondary",
                      "rounded-lg border border-[var(--terminal-line-strong)]",
                      "transition-colors duration-150",
                    )}
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

interface ProjectCardProps {
  image: string
  title: string
  delay: number
  isVisible: boolean
  index: number
  totalProjects: number
  onClick: () => void
  isSelected: boolean
}

export const ProjectCard = forwardRef<HTMLDivElement, ProjectCardProps>(
  ({ image, title, delay, isVisible, index, totalProjects, onClick, isSelected }, ref) => {
    const centerOffset = index - (totalProjects - 1) / 2
    const cardSpacing =
      totalProjects <= 3
        ? 55
        : Math.max(30, 138 / (totalProjects - 1))
    const rotationStep = totalProjects <= 3 ? 12 : 8
    const rotation = centerOffset * rotationStep
    const translation = centerOffset * cardSpacing
    const transitionDelay = isVisible ? delay : 0

    return (
      <div
        ref={ref}
        className={cn(
          "project-folder-card",
          isSelected && "opacity-0",
        )}
        style={{
          transform: isVisible
            ? `translateY(-90px) translateX(${translation}px) rotate(${rotation}deg) scale(1)`
            : "translateY(0px) translateX(0px) rotate(0deg) scale(0.5)",
          opacity: isSelected ? 0 : isVisible ? 1 : 0,
          transition: `transform 280ms cubic-bezier(0.16, 1, 0.3, 1) ${transitionDelay}ms, opacity 100ms ease-out ${transitionDelay}ms`,
          zIndex: totalProjects - index,
          left: "-40px",
          top: "-56px",
        }}
        onClick={(e) => {
          e.stopPropagation()
          onClick()
        }}
      >
        {isVideoFile(image) ? (
          <video src={image} className="w-full h-full object-cover" autoPlay loop muted playsInline />
        ) : (
          <img src={image || "/placeholder.svg"} alt={title} className="w-full h-full object-cover" />
        )}
        <div className="project-folder-card-overlay" />
        <p className="project-folder-card-title">{title}</p>
      </div>
    )
  },
)

ProjectCard.displayName = "ProjectCard"

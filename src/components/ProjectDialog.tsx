import { useEffect, useRef } from 'react'
import { ArrowUpRight, Github, X } from 'lucide-react'
import type { ProjectItem } from '../data/portfolio'

interface ProjectDialogProps {
  project: ProjectItem | null
  onClose: () => void
}

export function ProjectDialog({ project, onClose }: ProjectDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (project) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [project])

  // Light-dismiss fallback for browsers without HTMLDialogElement.closedBy
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
    }

    let pressedOutside = false
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e)
    }
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close()
    }

    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="project-dialog"
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="project-dialog-title"
      onClose={onClose}
    >
      {project && (
        <div className="project-dialog__inner">
          <header className="project-dialog__header">
            <div>
              <span className="mono-tag">CHECKPOINT {project.index}</span>
              <h1 id="project-dialog-title" className="project-dialog__title">
                {project.name}
              </h1>
              <p className="project-dialog__tagline">{project.tagline}</p>
            </div>
            <form method="dialog">
              <button
                type="submit"
                className="icon-btn"
                aria-label="Close project details"
                autoFocus
              >
                <X size={18} aria-hidden="true" />
              </button>
            </form>
          </header>

          {project.badge && (
            <p className="project-dialog__badge">{project.badge}</p>
          )}

          <div className="project-dialog__section">
            <h2>Architecture &amp; Engineering Highlights</h2>
            <ul className="bullet-list">
              {project.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="project-dialog__section">
            <h2>Stack</h2>
            <ul className="tag-list">
              {project.stack.map((tech) => (
                <li key={tech} className="tag">
                  {tech}
                </li>
              ))}
            </ul>
          </div>

          <footer className="project-dialog__actions">
            <a
              className="btn btn--primary"
              href={project.repoUrl}
              target="_blank"
              rel="noreferrer"
            >
              <Github size={16} aria-hidden="true" />
              <span>Source Code</span>
            </a>
            {project.liveUrl && (
              <a
                className="btn btn--ghost"
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
              >
                <span>Live Demo</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            )}
          </footer>
        </div>
      )}
    </dialog>
  )
}

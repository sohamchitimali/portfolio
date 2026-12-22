import { useEffect, useState } from 'react'
import { ArrowUpRight, FileDown, Github, Mail } from 'lucide-react'
import { CharacterStage } from './components/CharacterStage'
import { EntrySplash } from './components/EntrySplash'
import { ProjectDialog } from './components/ProjectDialog'
import { ThemeToggle } from './components/ThemeToggle'
import { TopoBackground } from './components/TopoBackground'
import {
  ACHIEVEMENTS,
  CERTIFICATIONS,
  EXPERIENCE,
  PROFILE,
  PROJECTS,
  RESUME_PDF_URL,
  SKILLS,
  type ProjectItem,
} from './data/portfolio'

export default function App() {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null)
  const [activeSection, setActiveSection] = useState<string>('hero')

  useEffect(() => {
    const ids = ['hero', 'projects', 'experience', 'skills', 'achievements', 'footer']
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)

    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id)
          }
        }
      },
      { rootMargin: '-35% 0px -45% 0px', threshold: 0.05 },
    )

    for (const el of elements) observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <EntrySplash />
      <div className="entry-spacer" aria-hidden="true" />
      <TopoBackground />

      <header className="site-header">
        <a href="#content" className="skip-link visually-hidden">
          Skip to content
        </a>
        <div className="site-header__inner">
          <a href="#content" className="brand-mark">
            <span className="brand-dot" aria-hidden="true" />
            <span>SOHAM.DEV</span>
          </a>

          <nav className="site-nav" aria-label="Primary">
            <a className="nav-link" href="#projects">
              PROJECTS
            </a>
            <a className="nav-link" href="#experience">
              EXPERIENCE
            </a>
            <a className="nav-link" href="#skills">
              STACK
            </a>
            <a className="nav-link" href="#achievements">
              HONORS
            </a>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="page-main">
        <section id="hero" className="hero" aria-labelledby="content">
          <div className="hero__intro">
            <div className="hero__meta-row">
              <span className="mono-tag">
                {PROFILE.coords} · {PROFILE.location}
              </span>
              <span className="mono-tag">
                <span lang="hi">{PROFILE.hiName}</span> · <span lang="ja">{PROFILE.jpName}</span>
              </span>
            </div>

            <h1 id="content" tabIndex={-1} className="hero__title">
              {PROFILE.name}
            </h1>

            <p className="hero__role">{PROFILE.role}</p>
            <p className="hero__exploring">
              EXPLORING: {PROFILE.exploring.join(' · ')}
            </p>

            <div className="hero__actions">
              <a className="btn btn--primary" href={RESUME_PDF_URL}>
                <FileDown size={16} aria-hidden="true" />
                <span>RESUME.PDF</span>
              </a>
              <a className="btn btn--ghost" href={`mailto:${PROFILE.email}`}>
                <Mail size={16} aria-hidden="true" />
                <span>CONTACT</span>
              </a>
              {PROFILE.links.map((item) => (
                <a
                  key={item.label}
                  className="btn btn--ghost"
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>{item.label.toUpperCase()}</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <CharacterStage activeSection={activeSection} />
        </section>

        <section id="projects" className="section" aria-labelledby="projects-heading">
          <div className="section__head">
            <h2 id="projects-heading" className="section__title">
              Featured Projects
            </h2>
            <span className="mono-tag">01 — 04 // SELECTED WORK</span>
          </div>

          <ul className="projects-grid">
            {PROJECTS.map((project) => (
              <li key={project.id} className="project-card">
                <div>
                  <div className="project-card__top">
                    <span className="mono-tag">CHECKPOINT {project.index}</span>
                    {project.badge && (
                      <span className="project-card__badge">{project.badge}</span>
                    )}
                  </div>
                  <h3 className="project-card__name">{project.name}</h3>
                  <p className="project-card__summary">{project.summary}</p>
                </div>

                <ul className="tag-list" aria-label={`${project.name} technologies`}>
                  {project.stack.slice(0, 5).map((tech) => (
                    <li key={tech} className="tag">
                      {tech}
                    </li>
                  ))}
                </ul>

                <div className="project-card__footer">
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => setSelectedProject(project)}
                  >
                    DETAILS
                  </button>

                  <div className="card-links">
                    <a
                      className="inline-link"
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Github size={14} aria-hidden="true" />
                      <span>Repo</span>
                    </a>
                    {project.liveUrl && (
                      <a
                        className="inline-link"
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span>Live</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="experience"
          className="section"
          aria-labelledby="experience-heading"
        >
          <div className="section__head">
            <h2 id="experience-heading" className="section__title">
              Experience &amp; Education
            </h2>
            <span className="mono-tag">{PROFILE.education}</span>
          </div>

          <ul className="timeline">
            {EXPERIENCE.map((exp) => (
              <li key={exp.company} className="timeline-card">
                <div className="timeline-card__head">
                  <div>
                    <h3 className="timeline-card__company">{exp.company}</h3>
                    <p className="timeline-card__role">{exp.role}</p>
                  </div>
                  <span className="mono-tag">
                    {exp.period} · {exp.location}
                  </span>
                </div>
                <ul className="bullet-list">
                  {exp.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>

        <section id="skills" className="section" aria-labelledby="skills-heading">
          <div className="section__head">
            <h2 id="skills-heading" className="section__title">
              Technical Loadout
            </h2>
            <span className="mono-tag">CORE COMPETENCIES</span>
          </div>

          <ul className="skills-grid">
            {SKILLS.map((group) => (
              <li key={group.category} className="skill-box">
                <div className="hero__meta-row">
                  <h3 className="skill-box__title">{group.category}</h3>
                  <span className="mono-tag" lang="ja">
                    {group.jp}
                  </span>
                </div>
                <ul className="tag-list">
                  {group.items.map((item) => (
                    <li key={item} className="tag">
                      {item}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="achievements"
          className="section"
          aria-labelledby="achievements-heading"
        >
          <div className="section__head">
            <h2 id="achievements-heading" className="section__title">
              Hackathons &amp; Certifications
            </h2>
            <span className="mono-tag">CREDENTIALS</span>
          </div>

          <div className="split-grid">
            <ul className="plain-list" aria-label="Hackathon achievements">
              {ACHIEVEMENTS.map((ach) => (
                <li key={ach.title}>
                  <div>
                    <strong>{ach.title}</strong>
                    <span>{ach.detail}</span>
                  </div>
                  {ach.linkUrl && ach.linkLabel && (
                    <a
                      className="inline-link"
                      href={ach.linkUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>{ach.linkLabel}</span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  )}
                </li>
              ))}
            </ul>

            <ul className="plain-list" aria-label="Certifications">
              {CERTIFICATIONS.map((cert) => (
                <li key={cert}>
                  <span>{cert}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer id="footer" className="site-footer">
        <span className="mono-tag">
          {PROFILE.name} · {PROFILE.email}
        </span>
        <ul className="footer-links">
          {PROFILE.links.map((item) => (
            <li key={item.label}>
              <a
                className="inline-link"
                href={item.href}
                target="_blank"
                rel="noreferrer"
              >
                <span>{item.label}</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </footer>

      <ProjectDialog
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </>
  )
}

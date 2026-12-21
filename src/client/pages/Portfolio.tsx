import React from 'react'
import ProjectCard from '../components/ProjectCard'
import { categories, projects } from '../content/projects'

/** The one full project list, shown in the Projects window at /portfolio. */
const Portfolio: React.FC = () => (
  <section className="w-full p-5">
    <nav aria-label="Project sections" className="jw-subnav">
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => {
            const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches
            document
              .getElementById(`group-${category.id}`)
              ?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
          }}
        >
          {category.label}
        </button>
      ))}
    </nav>
    <div className="mx-auto max-w-5xl">
      <p className="jw-muted mt-4">Things I&apos;ve built outside work.</p>

      {categories.map((category) => {
        const inGroup = projects.filter((project) => project.category === category.id)

        return (
          <section
            key={category.id}
            className="mt-8 first-of-type:mt-5"
            aria-labelledby={`group-${category.id}`}
          >
            <h3
              id={`group-${category.id}`}
              className="jw-group-heading"
              style={{ scrollMarginTop: 64 }}
            >
              {category.label}
            </h3>
            <p className="jw-muted mt-2 text-sm">{category.blurb}</p>

            <div className="mt-4 grid grid-cols-1 gap-4 @2xl:grid-cols-2">
              {inGroup.map((project) => (
                <ProjectCard key={project.source} project={project} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  </section>
)

export default Portfolio

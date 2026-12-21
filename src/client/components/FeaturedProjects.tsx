import React from 'react'
import { Link } from 'react-router'
import { projects } from '../content/projects'
import ProjectArt from './ProjectArt'
import Reveal from './Reveal'

const featured = projects.filter((p) => p.featured && p.art)

const FeaturedProjects: React.FC = () => (
  <section aria-labelledby="featured-heading" className="w-full px-6 py-12">
    <div className="mx-auto max-w-5xl">
      <h2 id="featured-heading" className="font-display text-3xl font-bold">
        Selected work
      </h2>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {featured.map((project, i) => (
          <Reveal key={project.name} delay={i * 120}>
            <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-300 bg-white text-left shadow-sm transition-transform duration-300 hover:-translate-y-1 dark:border-gray-700 dark:bg-gray-900">
              <div className="h-44 bg-[#e6edf4] dark:bg-[#1d2546]">
                <ProjectArt art={project.art!} />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-xl font-bold">
                  {project.url ? (
                    <a
                      href={project.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-4 hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      {project.name}
                    </a>
                  ) : (
                    project.name
                  )}
                </h3>
                <p className="mt-2 line-clamp-4 text-sm text-gray-700 dark:text-gray-300">
                  {project.blurb}
                </p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {project.tags.slice(0, 4).map((tag) => (
                    <li
                      key={tag}
                      className="rounded bg-gray-200 px-1.5 py-0.5 text-xs text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
                <p className="mt-auto pt-4">
                  <a
                    href={project.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm underline underline-offset-4 hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    Source
                  </a>
                </p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
      <p className="mt-8 text-center">
        <Link
          to="/portfolio"
          className="font-medium underline underline-offset-4 hover:text-blue-600 dark:hover:text-blue-400"
        >
          See all {projects.length} projects
        </Link>
      </p>
    </div>
  </section>
)

export default FeaturedProjects

import React from 'react'
import { resume } from '../content/resume'

const PDF = '/resume.pdf'

const { profile, experience, projects, skills, education } = resume

const BulletList: React.FC<{ items: { text: string }[] }> = ({ items }) => (
  <ul className="mt-4 list-disc space-y-3 pl-5 leading-7 text-gray-700 marker:text-emerald-600 dark:text-gray-300 dark:marker:text-emerald-400">
    {items.map((bullet) => (
      <li key={bullet.text}>{bullet.text}</li>
    ))}
  </ul>
)

// A long role opens on its first few bullets -- the resume lists them most
// important first -- and folds the rest. The limit sits one above the number
// shown so that nothing is ever folded to hide a single bullet.
const SHOWN = 3

const Bullets: React.FC<{ items: { text: string }[] }> = ({ items }) => {
  if (items.length <= SHOWN + 1) return <BulletList items={items} />

  return (
    <>
      <BulletList items={items.slice(0, SHOWN)} />
      <details className="group mt-3">
        <summary className="w-fit cursor-pointer text-sm font-medium underline underline-offset-4 hover:text-blue-600 dark:hover:text-blue-400">
          <span className="group-open:hidden">Show {items.length - SHOWN} more</span>
          <span className="hidden group-open:inline">Show fewer</span>
        </summary>
        <BulletList items={items.slice(SHOWN)} />
      </details>
    </>
  )
}

const SectionHeading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="mt-12 font-display text-2xl font-bold">{children}</h3>
)

const card =
  'mt-4 rounded-xl border border-gray-300 bg-white p-5 sm:p-6 dark:border-gray-700 dark:bg-gray-900'
const muted = 'text-sm text-gray-600 dark:text-gray-400'

const Resume: React.FC = () => (
  <section className="w-full max-w-2xl mx-auto p-6 text-left">
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <h2 className="text-2xl font-bold">Resume</h2>
      {/* Opens the PDF rather than saving it. The `download` attribute puts a
          file on someone's disk with no prompt and no chance to look first;
          this hands them the browser's own viewer, where saving is one click
          away if they want it. */}
      <a
        href={PDF}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-4 hover:text-blue-600 dark:hover:text-blue-400"
      >
        View PDF
      </a>
    </div>

    {/* The contact line from the PDF header -- location, email, LinkedIn,
        GitHub, this site -- is deliberately not repeated here. The footer
        already carries the social links on every page, the contact form is on
        the home page, and the PDF still has all of it for anyone who takes the
        file to read offline. */}

    <p className="mt-4 text-lg leading-8 text-gray-700 dark:text-gray-300">{profile.summary}</p>

    <SectionHeading>Experience</SectionHeading>
    {experience.map((role) => (
      <article key={`${role.company}-${role.start}`} className={card}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h4 className="font-display text-xl font-bold">{role.company}</h4>
          <span className={muted}>{role.dates}</span>
        </div>
        <p className="mt-1 font-medium">
          {role.title}
          {role.subtitle ? ` — ${role.subtitle}` : ''}
        </p>
        {role.location && <p className={muted}>{role.location}</p>}
        <Bullets items={role.bullets} />
      </article>
    ))}

    <SectionHeading>{projects.heading}</SectionHeading>
    <article className={card}>
      <h4 className="font-display text-xl font-bold">{projects.name}</h4>
      {projects.meta && <p className={muted}>{projects.meta}</p>}
      <Bullets items={projects.bullets} />
    </article>

    <SectionHeading>Skills</SectionHeading>
    <dl className="mt-4 space-y-5">
      {skills.groups.map((group) => (
        <div key={group.label}>
          <dt className="font-bold">{group.label}</dt>
          <dd className="mt-1 leading-7 text-gray-700 dark:text-gray-300">{group.text}</dd>
        </div>
      ))}
    </dl>

    <SectionHeading>Education</SectionHeading>
    <ul className="mt-4 space-y-1">
      {education.entries.map((entry) => (
        <li key={entry.degree} className="sm:flex sm:justify-between sm:gap-3">
          <span>{entry.degree}</span>
          {entry.detail && (
            <span className="text-sm text-gray-600 dark:text-gray-400">{entry.detail}</span>
          )}
        </li>
      ))}
    </ul>
  </section>
)

export default Resume

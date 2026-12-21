import React from 'react'
import { resume } from '../content/resume'

const PDF = '/resume.pdf'

const { profile, experience, projects, skills, education } = resume

const Bullets: React.FC<{ items: { text: string }[] }> = ({ items }) => (
  <ul className="mt-2 list-disc space-y-1 pl-5 jw-muted">
    {items.map((bullet) => (
      <li key={bullet.text}>{bullet.text}</li>
    ))}
  </ul>
)

const SectionHeading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="jw-group-heading mt-8">{children}</h3>
)

const Resume: React.FC = () => (
  <section className="mx-auto w-full max-w-3xl p-5 text-left">
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <p className="jw-serif text-xl font-bold">Jackson Wearn</p>
      {/* Opens the PDF rather than saving it. The `download` attribute puts a
          file on someone's disk with no prompt and no chance to look first;
          this hands them the browser's own viewer, where saving is one click
          away if they want it. */}
      <a href={PDF} target="_blank" rel="noopener noreferrer" className="jw-button">
        View PDF
      </a>
    </div>

    {/* The contact line from the PDF header -- location, email, LinkedIn,
        GitHub, this site -- is deliberately not repeated here. The dock
        already carries the social links on every page, the contact form has its
        own window, and the PDF still has all of it for anyone who takes the
        file to read offline. */}

    <p className="mt-4 jw-muted">{profile.summary}</p>

    <SectionHeading>Experience</SectionHeading>
    {experience.map((role) => (
      <article key={`${role.company}-${role.start}`} className="mt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h4 className="font-bold">{role.company}</h4>
          <span className="text-sm jw-muted">{role.dates}</span>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="italic jw-muted">
            {role.title}
            {role.subtitle ? ` — ${role.subtitle}` : ''}
          </p>
          {role.location && <span className="text-sm jw-muted">{role.location}</span>}
        </div>
        <Bullets items={role.bullets} />
      </article>
    ))}

    <SectionHeading>{projects.heading}</SectionHeading>
    <article className="mt-5">
      <h4 className="font-bold">{projects.name}</h4>
      {projects.meta && <p className="text-sm jw-muted">{projects.meta}</p>}
      <Bullets items={projects.bullets} />
    </article>

    <SectionHeading>Skills</SectionHeading>
    <dl className="mt-3 space-y-2">
      {skills.groups.map((group) => (
        <div key={group.label} className="@md:flex @md:gap-3">
          <dt className="font-bold @md:w-36 @md:shrink-0">{group.label}</dt>
          <dd className="jw-muted">{group.text}</dd>
        </div>
      ))}
    </dl>

    <SectionHeading>Education</SectionHeading>
    <ul className="mt-3 space-y-1">
      {education.entries.map((entry) => (
        <li key={entry.degree} className="@md:flex @md:justify-between @md:gap-3">
          <span>{entry.degree}</span>
          {entry.detail && <span className="text-sm jw-muted">{entry.detail}</span>}
        </li>
      ))}
    </ul>
  </section>
)

export default Resume

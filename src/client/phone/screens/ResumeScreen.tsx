import React from 'react'
import { IoChevronForward } from 'react-icons/io5'
import { type Role, resume, roleId } from '../../content/resume'
import Screen from './Screen'

const { profile, experience, projects, skills, education } = resume

const Heading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="jwm-heading">{children}</h3>
)

const Bullets: React.FC<{ items: { text: string }[] }> = ({ items }) => (
  <ul className="jwm-group jwm-prose jwm-bullets">
    {items.map((bullet) => (
      <li key={bullet.text}>{bullet.text}</li>
    ))}
  </ul>
)

/** The resume as grouped lists; each role opens its own page. */
const ResumeScreen: React.FC<{ show: (id: string) => void }> = ({ show }) => (
  <Screen>
    <div className="jwm-group jwm-prose">
      <p>{profile.summary}</p>
    </div>
    <div className="jwm-group">
      <a className="jwm-row" href="/resume.pdf" target="_blank" rel="noopener noreferrer">
        <span className="jwm-row-main jwm-link">View PDF</span>
        <IoChevronForward className="jwm-chevron" aria-hidden="true" />
      </a>
    </div>

    <Heading>Experience</Heading>
    <ul className="jwm-group">
      {experience.map((role) => (
        <li key={roleId(role)}>
          <button type="button" className="jwm-row" onClick={() => show(roleId(role))}>
            <span className="jwm-row-main">
              <span>{role.company}</span>
              <span className="jwm-secondary">{role.title}</span>
              <span className="jwm-secondary">{role.dates}</span>
            </span>
            <IoChevronForward className="jwm-chevron" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>

    <Heading>{projects.heading}</Heading>
    <p className="jwm-caption">
      {projects.name}
      {projects.meta ? ` · ${projects.meta}` : ''}
    </p>
    <Bullets items={projects.bullets} />

    <Heading>Skills</Heading>
    <dl className="jwm-group">
      {skills.groups.map((group) => (
        <div key={group.label} className="jwm-prose">
          <dt>{group.label}</dt>
          <dd className="jwm-secondary">{group.text}</dd>
        </div>
      ))}
    </dl>

    <Heading>Education</Heading>
    <ul className="jwm-group">
      {education.entries.map((entry) => (
        <li key={entry.degree} className="jwm-prose">
          <p>{entry.degree}</p>
          {entry.detail && <p className="jwm-secondary">{entry.detail}</p>}
        </li>
      ))}
    </ul>
  </Screen>
)

export const RoleScreen: React.FC<{ role: Role }> = ({ role }) => (
  <Screen>
    <div className="jwm-group jwm-prose">
      <p>{role.title}</p>
      {role.subtitle && <p className="jwm-secondary">{role.subtitle}</p>}
      <p className="jwm-secondary">
        {role.dates}
        {role.location ? ` · ${role.location}` : ''}
      </p>
    </div>
    <Bullets items={role.bullets} />
  </Screen>
)

export default ResumeScreen

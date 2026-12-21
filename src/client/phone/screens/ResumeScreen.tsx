import React from 'react'
import { IoChevronForward } from 'react-icons/io5'
import { type Role, resume, roleId } from '../../content/resume'
import Screen from './Screen'

const { profile, experience, projects, skills, education } = resume

const Heading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="ios-heading">{children}</h3>
)

const Bullets: React.FC<{ items: { text: string }[] }> = ({ items }) => (
  <ul className="ios-group ios-prose ios-bullets">
    {items.map((bullet) => (
      <li key={bullet.text}>{bullet.text}</li>
    ))}
  </ul>
)

/** The resume as grouped lists; each role opens its own page. */
const ResumeScreen: React.FC<{ show: (id: string) => void }> = ({ show }) => (
  <Screen title="Resume">
    <div className="ios-group ios-prose">
      <p>{profile.summary}</p>
    </div>
    <div className="ios-group">
      <a className="ios-row" href="/resume.pdf" target="_blank" rel="noopener noreferrer">
        <span className="ios-row-main ios-link">View PDF</span>
        <IoChevronForward className="ios-chevron" aria-hidden="true" />
      </a>
    </div>

    <Heading>Experience</Heading>
    <ul className="ios-group">
      {experience.map((role) => (
        <li key={roleId(role)}>
          <button type="button" className="ios-row" onClick={() => show(roleId(role))}>
            <span className="ios-row-main">
              <span>{role.company}</span>
              <span className="ios-secondary">{role.title}</span>
              <span className="ios-secondary">{role.dates}</span>
            </span>
            <IoChevronForward className="ios-chevron" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>

    <Heading>{projects.heading}</Heading>
    <p className="ios-caption">
      {projects.name}
      {projects.meta ? ` · ${projects.meta}` : ''}
    </p>
    <Bullets items={projects.bullets} />

    <Heading>Skills</Heading>
    <dl className="ios-group">
      {skills.groups.map((group) => (
        <div key={group.label} className="ios-prose">
          <dt>{group.label}</dt>
          <dd className="ios-secondary">{group.text}</dd>
        </div>
      ))}
    </dl>

    <Heading>Education</Heading>
    <ul className="ios-group">
      {education.entries.map((entry) => (
        <li key={entry.degree} className="ios-prose">
          <p>{entry.degree}</p>
          {entry.detail && <p className="ios-secondary">{entry.detail}</p>}
        </li>
      ))}
    </ul>
  </Screen>
)

export const RoleScreen: React.FC<{ role: Role }> = ({ role }) => (
  <Screen title={role.company}>
    <div className="ios-group ios-prose">
      <p>{role.title}</p>
      {role.subtitle && <p className="ios-secondary">{role.subtitle}</p>}
      <p className="ios-secondary">
        {role.dates}
        {role.location ? ` · ${role.location}` : ''}
      </p>
    </div>
    <Bullets items={role.bullets} />
  </Screen>
)

export default ResumeScreen

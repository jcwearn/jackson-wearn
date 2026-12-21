import React from 'react'
import { projects } from '../content/projects'
import Reveal from './Reveal'

const stats = [
  { value: '10+', label: 'years building backend systems' },
  { value: 'Go', label: 'preferred language' },
  { value: String(projects.length), label: 'projects built outside work' },
  { value: 'K8s', label: 'where my backend work runs' },
]

const Stats: React.FC = () => (
  <section aria-label="At a glance" className="w-full bg-gray-100 px-6 py-8 dark:bg-gray-900">
    <Reveal>
      <dl className="mx-auto grid max-w-4xl grid-cols-2 gap-6 text-center md:grid-cols-4">
        {stats.map(({ value, label }) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="mt-1 text-sm text-gray-600 dark:text-gray-400">{label}</dt>
            <dd className="font-display text-4xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </Reveal>
  </section>
)

export default Stats

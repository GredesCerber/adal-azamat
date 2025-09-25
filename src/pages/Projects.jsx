import { useNavigate } from 'react-router-dom'
import { projects } from './ProjectsData'
import './Projects.css'

export default function Projects() {
  const navigate = useNavigate()
  return (
    <section className="projects-section">
      <h2 className="projects-title">Проекты</h2>
      <div className="projects-grid">
        {projects.map((p) => (
          <div
            key={p.slug}
            className="project-card"
            onClick={() => navigate(`/projects/${p.slug}`)}
            style={{ cursor: 'pointer' }}
          >
            <h3>{p.title}</h3>
            <p>{p.short}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

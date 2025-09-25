import { useParams, Link } from 'react-router-dom'
import { projects } from './ProjectsData'
import './Projects.css'

export default function ProjectDetail() {
  const { slug } = useParams()
  const project = projects.find(p => p.slug === slug)

  if (!project) {
    return (
      <section className="projects-section">
        <h2 className="projects-title">Проект не найден</h2>
        <Link to="/projects" className="bg-blue-600 text-white px-4 py-2 rounded">Назад к проектам</Link>
      </section>
    )
  }

  return (
    <section className="projects-section">
      <h2 className="projects-title">{project.title}</h2>
      <div className="modal-section">
        <strong>Цель:</strong>
        <div>{project.details.goal}</div>
      </div>
      <div className="modal-section">
        <strong>Задачи:</strong>
        <ul>
          {project.details.tasks.map((task, i) => (
            <li key={i}>{task}</li>
          ))}
        </ul>
      </div>
      <div className="modal-section">
        <strong>Основные мероприятия:</strong>
        <ul>
          {project.details.events.map((event, i) => (
            <li key={i}>{event}</li>
          ))}
        </ul>
      </div>
      {project.details.results && (
        <div className="modal-section">
          <strong>Ожидаемые результаты:</strong>
          <ul>
            {project.details.results.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}
      {project.details.recommendations && (
        <div className="modal-section">
          <strong>Рекомендации по реализации:</strong>
          <ul>
            {project.details.recommendations.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}
      {project.details.resources && (
        <div className="modal-section">
          <strong>Ресурсы и ссылки:</strong>
          <ul>
            {project.details.resources.map((r, i) => (
              <li key={i}><a href={r} target="_blank" rel="noopener noreferrer">{r}</a></li>
            ))}
          </ul>
        </div>
      )}
      {project.details.quotes && (
        <div className="modal-section">
          <strong>Цитаты:</strong>
          <ul>
            {project.details.quotes.map((q, i) => (
              <li key={i} style={{fontStyle:'italic'}}>{q}</li>
            ))}
          </ul>
        </div>
      )}
      {project.details.extra && (
        <div className="modal-section">
          <strong>Дополнительно:</strong>
          <div>{project.details.extra}</div>
        </div>
      )}
      <Link to="/projects" className="bg-blue-600 text-white px-4 py-2 rounded">Назад к проектам</Link>
    </section>
  )
}

'use client';

import SmoothSurface from './smooth-surface';
import ProjectCover, { TravelMark } from './project-covers';
import { ListokMark } from './listok-case';

export const projects=[
 {id:'flight',name:'Яндекс Путешествия',date:'1.11.26',dateTime:'2026-11-01',title:'Редизайн экрана деталей авиабилета',text:'Переосмысливаю экран деталей авиабилета: маршрут, пересадки и условия тарифа собраны в понятную последовательность.',kind:'flight'},
 {id:'listok',name:'Листок',date:'27.11.26',dateTime:'2026-11-27',title:'Личная канбан-доска',text:'Создаю простую доску, где задачи можно записать, изменить и переместить прямо в колонке.',kind:'listok'},
] as const;
export type Project=(typeof projects)[number];

const visibleProjects = projects.filter(project => project.id !== 'listok');

function ProjectCard({ project, onOpen }: { project: Project; onOpen: () => void }) {
  if (project.id === 'flight') {
    return (
      <article className="flight-preview" aria-label={project.title}>
        <img
          className="flight-preview-cover"
          src="./avia-project-cover.png"
          width={1090}
          height={1510}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <h2 className="flight-preview-title">{project.title}</h2>
        <div className="flight-preview-footer">
          <div className="flight-preview-brand">
            <TravelMark />
            <span>{project.name}</span>
          </div>
          <button type="button" className="flight-preview-read" onClick={onOpen} aria-label={`Читать: ${project.title}`}>
            Читать
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="feed-card" aria-label={project.title}>
      <SmoothSurface className={`project-card project-${project.kind}`}>
        <ProjectCover kind={project.kind} />
        <div className="project-brand">
          <ListokMark />
          <span>{project.name}</span>
          <time dateTime={project.dateTime}>{project.date}</time>
        </div>
        <div className="project-caption">
          <h2>{project.title}</h2>
          <p className="project-summary">{project.text}</p>
          <button type="button" className="read-project" onClick={onOpen} aria-label={`Читать: ${project.title}`}>
            Читать
          </button>
        </div>
      </SmoothSurface>
    </article>
  );
}

export default function ProjectFeed({ onOpen }: { onOpen: (project: Project) => void }) {
  return (
    <section className="project-feed" aria-label="Проекты">
      {visibleProjects.map(project => (
        <ProjectCard key={project.id} project={project} onOpen={() => onOpen(project)} />
      ))}
    </section>
  );
}

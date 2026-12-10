'use client';

import { useCallback, useEffect, useState } from 'react';
import CaseSheet from './components/case-sheet';
import PortfolioAbout from './components/portfolio-about';
import PortraitHead from './components/portrait-head';
import ProjectFeed, { projects, type Project } from './components/project-feed';

export default function Home() {
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    const caseId = new URLSearchParams(location.search).get('case');
    setProject(projects.find(project => project.id === caseId) ?? null);
  }, []);

  const closeProject = useCallback(() => setProject(null), []);

  return (
    <main className="portfolio">
      <section className="profile" aria-label="О Ване">
        <PortfolioAbout headingId="about-title" portrait={<PortraitHead />} />
      </section>

      <ProjectFeed onOpen={setProject} />
      <CaseSheet project={project} onClose={closeProject} />
    </main>
  );
}

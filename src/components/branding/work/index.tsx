'use client';

import { useCallback, useState } from 'react';
import Reader from './reader';
import KitSection from './kit-section';
import ProjectsSection from './projects-section';
import ProfilesSection from './profiles-section';
import MagazineSection from './magazine-section';
import FlyersSection from './flyers-section';
import SetupSection from './setup-section';
import type { OpenReader, Piece } from './work-data';

// The real work, in six chapters that share one full-screen viewer
export default function BrandingWork() {
  const [view, setView] = useState<{ title: string; pieces: Piece[]; start: number } | null>(null);
  const open = useCallback<OpenReader>((title, pieces, start = 0) => setView({ title, pieces, start }), []);
  return (
    <>
      <KitSection open={open} />
      <ProjectsSection open={open} />
      <ProfilesSection open={open} />
      <MagazineSection open={open} />
      <FlyersSection open={open} />
      <SetupSection />
      {view && <Reader {...view} onClose={() => setView(null)} />}
    </>
  );
}

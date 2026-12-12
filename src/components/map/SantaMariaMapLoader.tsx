'use client';

import dynamic from 'next/dynamic';
import type { SantaMariaMapProps } from '@/types/map';

const SantaMariaMap3D = dynamic(() => import('./SantaMariaMap3D'), {
  ssr: false,
  loading: () => (
    <div
      className="w-full h-full min-h-[480px] rounded-2xl bg-slate-100 border border-gray-200/80 animate-pulse flex flex-col items-center justify-center gap-3 text-slate-500"
      role="status"
      aria-label="Loading 3D Interactive Map of Santa Maria"
    >
      <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center text-2xl">
        <i className="bi bi-globe-asia-australia" />
      </div>
      <div className="text-sm font-semibold text-slate-700">Loading 3D Municipality Map...</div>
      <div className="text-xs text-slate-500">Preparing 24 Barangay boundaries &amp; 3D terrain</div>
    </div>
  ),
});

export default function SantaMariaMapLoader(props: SantaMariaMapProps) {
  return <SantaMariaMap3D {...props} />;
}

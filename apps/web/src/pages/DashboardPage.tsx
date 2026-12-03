import React, { useEffect, useState } from 'react';
import { api } from '../api/client';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.overview().then(setData).catch(e => setError(e.message)); }, []);
  if (error) return <p className="text-red-300">{error}</p>;
  if (!data) return <p className="text-zinc-400">Loading overview...</p>;
  const cards = [
    ['Coworkers', data.coworkers], ['Execution traces', data.traces],
    ['Evaluations', data.evaluationsCompleted], ['Behavior pass rate', `${Math.round(data.behavioralPassRate * 100)}%`],
    ['Active drift incidents', data.activeDriftIncidents], ['Pending proposals', data.pendingProposals],
    ['Security findings', data.securityFindings]
  ];
  return <div><h1 className="mb-6 text-2xl font-semibold">Self-improvement overview</h1><div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{cards.map(([label, value]) =>
    <div key={String(label)} className="rounded-xl border border-zinc-800 bg-zinc-900 p-5"><div className="text-xs uppercase text-zinc-500">{label}</div><div className="mt-2 text-2xl font-semibold">{value}</div></div>
  )}</div></div>;
};

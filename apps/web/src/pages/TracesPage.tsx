import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

export const TracesPage: React.FC = () => {
  const [traces, setTraces] = useState<any[]>([]);
  const [status, setStatus] = useState('');
  const load = () => api.traces(status ? `?status=${status}` : '').then(setTraces);
  useEffect(() => { load(); }, [status]);
  return <div><div className="mb-6 flex items-center justify-between"><h1 className="text-2xl font-semibold">Trace Explorer</h1><select value={status} onChange={e => setStatus(e.target.value)} className="rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm"><option value="">All statuses</option><option>COMPLETED</option><option>FAILED</option><option>RUNNING</option></select></div><div className="overflow-hidden rounded-xl border border-zinc-800">{traces.map(t =>
    <Link key={t.id} to={`/traces/${t.id}`} className="flex items-center justify-between border-b border-zinc-800 p-4 last:border-0 hover:bg-zinc-900"><div><div className="text-sm">{t.task}</div><div className="mt-1 text-xs text-zinc-500">{t.coworker?.name} · {t.runId}</div></div><span className={t.status === 'FAILED' ? 'text-red-300' : 'text-emerald-300'}>{t.status}</span></Link>
  )}</div></div>;
};

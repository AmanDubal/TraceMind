import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

export const CoworkersPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const navigate = useNavigate();
  useEffect(() => { api.coworkers().then(setItems); }, []);
  return <div><h1 className="mb-6 text-2xl font-semibold">Coworkers</h1><div className="space-y-3">{items.map(c =>
    <button key={c.id} onClick={() => navigate(`/configuration/${c.id}`)} className="w-full rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-left">
      <div className="flex justify-between"><div><div className="font-medium">{c.name}</div><div className="mt-1 text-sm text-zinc-400">{c.description}</div></div><span className="text-xs text-emerald-300">{c.status}</span></div>
      <div className="mt-3 text-xs text-zinc-500">{c.traces?.length || 0} recent traces · {c.configurations?.[0]?.version ? `Configuration v${c.configurations[0].version}` : 'No active version'}</div>
    </button>
  )}</div></div>;
};

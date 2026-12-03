import React, { useEffect, useState } from 'react';
import { api } from '../api/client';

export const DriftPage: React.FC = () => {
  const [drift,setDrift]=useState<any[]>([]);
  const [roots,setRoots]=useState<any[]>([]);
  const load=async()=>{setDrift(await api.drift());setRoots(await api.rootCauses())};
  useEffect(()=>{load()},[]);
  return <div><div className="mb-6 flex justify-between"><h1 className="text-2xl font-semibold">Drift & Root Cause</h1><button onClick={async()=>{await api.analyzeDrift();load()}} className="rounded bg-indigo-600 px-4 py-2 text-sm">Analyze drift</button></div><h2 className="mb-3 font-medium">Drift incidents</h2><div className="mb-8 space-y-3">{drift.map(d=><div key={d.id} className="rounded-xl border border-zinc-800 p-4"><div className="flex justify-between"><div className="font-medium">{d.behavior.name}</div><span className="text-xs text-amber-300">{d.severity} · {d.trend}</span></div><p className="mt-2 text-sm text-zinc-400">Pass rate {Math.round(d.baselinePassRate*100)}% → {Math.round(d.currentPassRate*100)}% · {d.affectedTraceCount} traces</p><button onClick={()=>api.analyzeRootCause(d.id).then(load)} className="mt-3 text-xs text-indigo-300">Analyze root cause</button></div>)}</div><h2 className="mb-3 font-medium">Root-cause analyses</h2><div className="space-y-3">{roots.map(r=><div key={r.id} className="rounded-xl border border-zinc-800 p-4"><div className="flex justify-between"><div>{r.category}</div><div className="text-xs text-zinc-500">{Math.round(r.confidence*100)}% confidence</div></div><p className="mt-2 text-sm text-zinc-400">{r.hypothesis}</p><button onClick={()=>api.generateProposal(r.id).then(()=>window.location.assign('/proposals'))} className="mt-3 text-xs text-indigo-300">Generate proposal</button></div>)}</div></div>;
};

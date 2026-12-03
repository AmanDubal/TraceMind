import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';

export const TraceDetailPage: React.FC = () => {
  const { id } = useParams();
  const [trace, setTrace] = useState<any>(null);
  useEffect(() => { if (id) api.trace(id).then(setTrace); }, [id]);
  if (!trace) return <p>Loading trace...</p>;
  return <div><h1 className="text-2xl font-semibold">{trace.task}</h1><p className="mb-6 mt-1 text-sm text-zinc-500">{trace.coworker?.name} · {trace.status} · v{trace.configurationVersion}</p><div className="grid gap-6 lg:grid-cols-3"><div className="lg:col-span-2 space-y-2">{trace.events.map((e:any) => <div key={e.id} className="rounded-lg border border-zinc-800 bg-zinc-900 p-4"><div className="flex justify-between"><span className="text-sm font-medium">{e.eventType}</span><span className="text-xs text-zinc-500">#{e.sequence}</span></div><pre className="mt-2 max-h-40 overflow-auto text-xs text-zinc-400">{JSON.stringify({input:e.input,output:e.output,error:e.error},null,2)}</pre></div>)}</div><aside className="space-y-3"><h2 className="font-semibold">Evaluations</h2>{trace.evaluations.map((e:any)=><div key={e.id} className="rounded-lg border border-zinc-800 p-4"><div className="text-sm">{e.behavior.name}</div><div className={e.result==='FAIL'?'mt-2 text-red-300':'mt-2 text-emerald-300'}>{e.result} · {Math.round(e.confidence*100)}%</div><p className="mt-2 text-xs text-zinc-400">{e.explanation}</p></div>)}</aside></div></div>;
};

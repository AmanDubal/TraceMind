import React, { useEffect, useState } from 'react';
import { api } from '../api/client';

export const EvaluationsPage: React.FC = () => {
  const [items,setItems]=useState<any[]>([]);
  useEffect(()=>{api.evaluations().then(setItems)},[]);
  return <div><h1 className="mb-6 text-2xl font-semibold">Judge Evaluations</h1><div className="space-y-3">{items.map(e=><div key={e.id} className="rounded-xl border border-zinc-800 bg-zinc-900 p-4"><div className="flex justify-between"><div><div className="font-medium">{e.behavior.name}</div><div className="mt-1 text-xs text-zinc-500">{e.trace.coworker.name} · {e.judgeType}</div></div><div className={e.result==='FAIL'?'text-red-300':'text-emerald-300'}>{e.result} · {Math.round(e.confidence*100)}%</div></div><p className="mt-3 text-sm text-zinc-400">{e.explanation}</p><div className="mt-2 text-xs text-zinc-500">Evidence: {(e.evidenceEventIds as string[]).join(', ') || 'none'}</div></div>)}</div></div>;
};

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

export const ProposalsPage: React.FC = () => {
  const [items,setItems]=useState<any[]>([]);
  useEffect(()=>{api.proposals().then(setItems)},[]);
  return <div><h1 className="mb-6 text-2xl font-semibold">Improvement Proposals</h1><div className="space-y-3">{items.map(p=><Link key={p.id} to={`/proposals/${p.id}`} className="block rounded-xl border border-zinc-800 bg-zinc-900 p-4"><div className="flex justify-between"><div><div className="font-medium">{p.title}</div><div className="mt-1 text-sm text-zinc-400">{p.problemSummary}</div></div><span className="text-xs text-amber-300">{p.status}</span></div></Link>)}</div></div>;
};

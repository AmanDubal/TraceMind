import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

export const ExecutionMonitorPage: React.FC=()=>{const [traces,setTraces]=useState<any[]>([]);useEffect(()=>{const load=()=>api.traces().then(setTraces);load();const timer=setInterval(load,3000);return()=>clearInterval(timer)},[]);return <div><h1 className="mb-6 text-2xl font-semibold">Execution Monitor</h1><div className="space-y-2">{traces.map(t=><Link key={t.id} to={`/traces/${t.id}`} className="flex justify-between rounded-lg border border-zinc-800 p-4"><div><div>{t.task}</div><div className="text-xs text-zinc-500">{t.coworker.name}</div></div><span className="text-xs">{t.status}</span></Link>)}</div></div>};

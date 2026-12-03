import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';

export const ConfigurationPage: React.FC=()=>{const {coworkerId}=useParams();const [versions,setVersions]=useState<any[]>([]);useEffect(()=>{if(coworkerId)api.configurationVersions(coworkerId).then(setVersions)},[coworkerId]);return <div><h1 className="mb-6 text-2xl font-semibold">Configuration History</h1><div className="space-y-3">{versions.map(v=><div key={v.id} className="rounded-xl border border-zinc-800 p-4"><div className="flex justify-between"><span>Version {v.version}</span><span className="text-xs text-emerald-300">{v.status}</span></div><pre className="mt-3 text-xs text-zinc-500">{JSON.stringify({instructions:v.instructions,toolContracts:v.toolContracts,permissions:v.permissions,operating:v.operating},null,2)}</pre></div>)}</div></div>};

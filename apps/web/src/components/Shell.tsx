import React from 'react';
import { NavLink } from 'react-router-dom';

const links = [
  ['/', 'Overview'], ['/coworkers', 'Coworkers'], ['/traces', 'Trace Explorer'],
  ['/behaviors', 'Behaviors'], ['/evaluations', 'Evaluations'], ['/drift', 'Drift & Root Cause'],
  ['/proposals', 'Proposals'], ['/monitor', 'Execution Monitor']
];

export const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-zinc-950 text-zinc-100">
    <aside className="fixed left-0 top-0 h-screen w-64 border-r border-zinc-800 bg-zinc-900/80 p-5">
      <div className="mb-8 text-lg font-semibold text-indigo-300">FlowPilot</div>
      <nav className="space-y-1">
        {links.map(([path, label]) => (
          <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) =>
            `block rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-indigo-950/70 text-indigo-200' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'}`
          }>{label}</NavLink>
        ))}
      </nav>
      <div className="absolute bottom-5 left-5 right-5 rounded-lg border border-zinc-800 p-3 text-xs text-zinc-500">
        Simulated observability environment
      </div>
    </aside>
    <main className="ml-64 min-h-screen p-8">{children}</main>
  </div>
);

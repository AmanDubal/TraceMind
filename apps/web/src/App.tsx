import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from './pages/DashboardPage';
import { CoworkersPage } from './pages/CoworkersPage';
import { TracesPage } from './pages/TracesPage';
import { TraceDetailPage } from './pages/TraceDetailPage';
import { BehaviorsPage } from './pages/BehaviorsPage';
import { EvaluationsPage } from './pages/EvaluationsPage';
import { DriftPage } from './pages/DriftPage';
import { ProposalsPage } from './pages/ProposalsPage';
import { ProposalDetailPage } from './pages/ProposalDetailPage';
import { ConfigurationPage } from './pages/ConfigurationPage';
import { ExecutionMonitorPage } from './pages/ExecutionMonitorPage';
import { Shell } from './components/Shell';

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/coworkers" element={<CoworkersPage />} />
        <Route path="/traces" element={<TracesPage />} />
        <Route path="/traces/:id" element={<TraceDetailPage />} />
        <Route path="/behaviors" element={<BehaviorsPage />} />
        <Route path="/evaluations" element={<EvaluationsPage />} />
        <Route path="/drift" element={<DriftPage />} />
        <Route path="/proposals" element={<ProposalsPage />} />
        <Route path="/proposals/:id" element={<ProposalDetailPage />} />
        <Route path="/configuration/:coworkerId" element={<ConfigurationPage />} />
        <Route path="/monitor" element={<ExecutionMonitorPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}

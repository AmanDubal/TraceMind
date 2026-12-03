const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

async function request(path: string, options?: RequestInit) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) }
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${response.status})`);
  }
  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  overview: () => request('/api/dashboard/overview'),
  trends: () => request('/api/dashboard/trends'),
  coworkers: () => request('/api/coworkers'),
  coworker: (id: string) => request(`/api/coworkers/${id}`),
  traces: (params = '') => request(`/api/traces${params}`),
  trace: (id: string) => request(`/api/traces/${id}`),
  behaviors: () => request('/api/behaviors'),
  saveBehavior: (body: any, id?: string) =>
    request(id ? `/api/behaviors/${id}` : '/api/behaviors', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify(body)
    }),
  disableBehavior: (id: string) => request(`/api/behaviors/${id}`, { method: 'DELETE' }),
  evaluations: (params = '') => request(`/api/evaluations${params}`),
  runEvaluation: (traceId: string) => request(`/api/evaluations/run/${traceId}`, { method: 'POST' }),
  drift: () => request('/api/drift'),
  analyzeDrift: () => request('/api/drift/analyze', { method: 'POST', body: '{}' }),
  rootCauses: () => request('/api/root-causes'),
  analyzeRootCause: (driftId: string) => request(`/api/root-causes/analyze/${driftId}`, { method: 'POST', body: '{}' }),
  proposals: () => request('/api/proposals'),
  proposal: (id: string) => request(`/api/proposals/${id}`),
  generateProposal: (rootCauseId: string) => request(`/api/proposals/generate/${rootCauseId}`, { method: 'POST', body: '{}' }),
  approve: (id: string, reason: string) => request(`/api/proposals/${id}/approve`, { method: 'POST', body: JSON.stringify({ reason, actorId: 'admin' }) }),
  reject: (id: string, reason: string) => request(`/api/proposals/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason, actorId: 'admin' }) }),
  apply: (id: string) => request(`/api/proposals/${id}/apply`, { method: 'POST', body: '{}' }),
  configurationVersions: (coworkerId: string) => request(`/api/coworkers/${coworkerId}/configuration/versions`)
};

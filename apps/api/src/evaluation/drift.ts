import { prisma } from '../db';

export function calculatePassRate(results: ('PASS' | 'FAIL' | 'NEEDS_REVIEW' | 'NOT_APPLICABLE')[]) {
  if (results.length === 0) return 0;
  return results.filter(result => result === 'PASS').length / results.length;
}

export function shouldDetectDrift(
  baselinePassRate: number,
  currentPassRate: number,
  sampleCount: number,
  minimumSamples = 5,
  threshold = 0.15
) {
  return sampleCount >= minimumSamples && baselinePassRate - currentPassRate >= threshold;
}

export async function analyzeDrift(tenantId: string, minimumSamples = 5, threshold = 0.15) {
  const behaviors = await prisma.behavior.findMany({ where: { tenantId, enabled: true } });
  const coworkers = await prisma.coworker.findMany({ where: { tenantId, status: 'ACTIVE' } });
  const incidents: any[] = [];

  for (const coworker of coworkers) {
    for (const behavior of behaviors) {
      const applicable = (behavior.applicableCoworkers as string[]).length === 0 ||
        (behavior.applicableCoworkers as string[]).includes(coworker.id);
      if (!applicable) continue;

      const traces = await prisma.executionTrace.findMany({
        where: { tenantId, coworkerId: coworker.id },
        include: { evaluations: { where: { behaviorId: behavior.id } } },
        orderBy: { startTime: 'desc' },
        take: minimumSamples * 2
      });
      if (traces.length < minimumSamples) continue;

      const ordered = traces.reverse();
      const midpoint = Math.max(1, Math.floor(ordered.length / 2));
      const baseline = ordered.slice(0, midpoint);
      const current = ordered.slice(midpoint);
      const passRate = (window: typeof baseline) =>
        window.length ? window.filter(t => t.evaluations.every(e => e.result === 'PASS')).length / window.length : 0;
      const baselineRate = passRate(baseline);
      const currentRate = passRate(current);
      const failureRate = 1 - currentRate;

      if (baselineRate - currentRate >= threshold) {
        const severity = failureRate >= 0.5 ? 'HIGH' : 'MEDIUM';
        const supportingTraceIds = current
          .filter(t => t.evaluations.some(e => e.result === 'FAIL'))
          .map(t => t.id);
        const incident = await prisma.driftIncident.create({
          data: {
            tenantId,
            coworkerId: coworker.id,
            behaviorId: behavior.id,
            baselinePassRate: baselineRate,
            currentPassRate: currentRate,
            failureRate,
            affectedTraceCount: supportingTraceIds.length,
            severity,
            trend: 'INCREASING',
            firstDetectedAt: new Date(),
            lastObservedAt: new Date(),
            supportingTraceIds
          }
        });
        incidents.push(incident);
      }
    }
  }
  return incidents;
}

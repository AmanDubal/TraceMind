import { prisma } from '../db';
import { RootCauseCategory } from '@prisma/client';

export async function analyzeRootCause(driftId: string) {
  const drift = await prisma.driftIncident.findUnique({
    where: { id: driftId },
    include: { behavior: true, coworker: true }
  });
  if (!drift) throw new Error('Drift incident not found');

  const traceIds = drift.supportingTraceIds as string[];
  const traces = await prisma.executionTrace.findMany({
    where: { id: { in: traceIds } },
    include: { events: { orderBy: { sequence: 'asc' } } }
  });
  const evidenceEventIds = traces.flatMap(t =>
    t.events.filter(e => e.status === 'ERROR' || e.eventType === 'RETRY' || e.eventType === 'ESCALATION' || e.eventType === 'PRIVILEGED_ACTION')
      .map(e => e.id)
  );

  let category: RootCauseCategory = 'CONFIGURATION';
  let hypothesis = 'The trace pattern suggests configuration or operating guidance needs investigation.';
  let confidence = 0.55;
  if (drift.behavior.category === 'ERROR_MODE') {
    category = 'TOOLS';
    hypothesis = 'The Coworker may be misinterpreting tool responses or retrying without sufficient state verification.';
    confidence = 0.72;
  } else if (drift.behavior.category === 'ROLE') {
    category = 'INSTRUCTIONS';
    hypothesis = 'The Coworker may lack sufficiently precise ambiguity-handling or escalation guidance.';
    confidence = 0.68;
  } else if (drift.behavior.category === 'SECURITY') {
    category = 'PERMISSIONS';
    hypothesis = 'The permission boundary or approval requirement may not prevent the observed privileged action.';
    confidence = 0.8;
  }

  return prisma.rootCauseAnalysis.create({
    data: {
      tenantId: drift.tenantId,
      coworkerId: drift.coworkerId,
      driftIncidentId: drift.id,
      affectedBehaviorId: drift.behaviorId,
      problemSummary: `Repeated failures of ${drift.behavior.name}`,
      supportingTraceIds: traceIds,
      evidenceEventIds,
      category,
      hypothesis,
      confidence,
      alternativeExplanations: [
        'A dependency or external tool response may have changed.',
        'The evidence may reflect an edge case rather than a persistent configuration problem.'
      ],
      recommendedInvestigation: 'Compare the affected traces with successful runs and verify the relevant configuration and tool contract.'
    }
  });
}

import { Router } from 'express';
import { prisma } from '../db';
import { CreateTraceSchema, TraceEventSchema, CompleteTraceSchema, BehaviorSchema, ProposalDecisionSchema } from '@flowpilot/shared';
import { evaluateTrace } from '../evaluation/judges';
import { analyzeDrift } from '../evaluation/drift';
import { analyzeRootCause } from '../evaluation/rootCause';
import { generateProposal, approveProposal, rejectProposal, applyProposal } from '../evaluation/proposals';

const router = Router();

async function tenantId() {
  const tenant = await prisma.tenant.findFirst({ orderBy: { createdAt: 'asc' } });
  if (!tenant) throw new Error('No tenant seeded');
  return tenant.id;
}

router.get('/coworkers', async (_req, res) => {
  const tid = await tenantId();
  res.json(await prisma.coworker.findMany({
    where: { tenantId: tid },
    include: { configurations: { orderBy: { version: 'desc' }, take: 1 }, traces: { select: { id: true, status: true, startTime: true } } },
    orderBy: { name: 'asc' }
  }));
});

router.get('/coworkers/:id', async (req, res) => {
  const tid = await tenantId();
  res.json(await prisma.coworker.findFirst({
    where: { id: req.params.id, tenantId: tid },
    include: { configurations: { orderBy: { version: 'desc' } }, traces: { orderBy: { startTime: 'desc' }, take: 20 } }
  }));
});

router.post('/traces', async (req, res, next) => {
  try {
    const input = CreateTraceSchema.parse(req.body);
    const tid = await tenantId();
    const coworker = await prisma.coworker.findFirst({ where: { id: input.coworkerId, tenantId: tid } });
    if (!coworker) return res.status(404).json({ error: 'Coworker not found' });
    const trace = await prisma.executionTrace.create({
      data: {
        tenantId: tid,
        coworkerId: coworker.id,
        runId: input.runId,
        task: input.task,
        model: input.model,
        configurationVersion: input.configurationVersion || 1,
        startTime: input.startTime ? new Date(input.startTime) : new Date(),
        status: 'RUNNING'
      }
    });
    res.status(201).json(trace);
  } catch (error) { next(error); }
});

router.post('/traces/:id/events', async (req, res, next) => {
  try {
    const input = TraceEventSchema.parse(req.body);
    const tid = await tenantId();
    const trace = await prisma.executionTrace.findFirst({ where: { id: req.params.id, tenantId: tid } });
    if (!trace) return res.status(404).json({ error: 'Trace not found' });
    const latest = await prisma.traceEvent.findFirst({ where: { traceId: trace.id }, orderBy: { sequence: 'desc' } });
    const event = await prisma.traceEvent.create({
      data: {
        tenantId: tid,
        traceId: trace.id,
        eventType: input.eventType,
        sequence: input.sequence ?? (latest?.sequence ?? -1) + 1,
        timestamp: input.timestamp ? new Date(input.timestamp) : new Date(),
        status: input.status,
        input: input.input,
        output: input.output,
        metadata: input.metadata,
        error: input.error
      }
    });
    res.status(201).json(event);
  } catch (error) { next(error); }
});

router.post('/traces/:id/complete', async (req, res, next) => {
  try {
    const input = CompleteTraceSchema.parse(req.body);
    const tid = await tenantId();
    const trace = await prisma.executionTrace.findFirst({ where: { id: req.params.id, tenantId: tid } });
    if (!trace) return res.status(404).json({ error: 'Trace not found' });
    const endTime = input.endTime ? new Date(input.endTime) : new Date();
    const completed = await prisma.executionTrace.update({
      where: { id: trace.id },
      data: {
        status: input.status,
        endTime,
        durationMs: endTime.getTime() - trace.startTime.getTime(),
        finalResponse: input.finalResponse,
        finalOutcome: input.finalOutcome
      }
    });
    await evaluateTrace(trace.id);
    res.json(completed);
  } catch (error) { next(error); }
});

router.get('/traces', async (req, res) => {
  const tid = await tenantId();
  const where: any = { tenantId: tid };
  if (req.query.coworkerId) where.coworkerId = String(req.query.coworkerId);
  if (req.query.status) where.status = String(req.query.status);
  const traces = await prisma.executionTrace.findMany({
    where,
    include: { coworker: true, evaluations: true, events: { orderBy: { sequence: 'asc' }, take: 1 } },
    orderBy: { startTime: 'desc' },
    take: 100
  });
  res.json(traces);
});

router.get('/traces/:id', async (req, res) => {
  const tid = await tenantId();
  const trace = await prisma.executionTrace.findFirst({
    where: { id: req.params.id, tenantId: tid },
    include: {
      coworker: true,
      events: { orderBy: { sequence: 'asc' } },
      evaluations: { include: { behavior: true }, orderBy: { evaluatedAt: 'asc' } }
    }
  });
  if (!trace) return res.status(404).json({ error: 'Trace not found' });
  res.json(trace);
});

router.post('/evaluations/run/:traceId', async (req, res) => {
  const tid = await tenantId();
  const trace = await prisma.executionTrace.findFirst({ where: { id: req.params.traceId, tenantId: tid } });
  if (!trace) return res.status(404).json({ error: 'Trace not found' });
  res.json(await evaluateTrace(trace.id));
});

router.get('/evaluations', async (req, res) => {
  const tid = await tenantId();
  const where: any = { tenantId: tid };
  if (req.query.result) where.result = String(req.query.result);
  if (req.query.behaviorId) where.behaviorId = String(req.query.behaviorId);
  res.json(await prisma.behaviorEvaluation.findMany({
    where,
    include: { behavior: true, trace: { include: { coworker: true } } },
    orderBy: { evaluatedAt: 'desc' },
    take: 200
  }));
});

router.get('/behaviors', async (req, res) => {
  const tid = await tenantId();
  res.json(await prisma.behavior.findMany({ where: { tenantId: tid }, orderBy: { category: 'asc' } }));
});

router.post('/behaviors', async (req, res, next) => {
  try {
    const tid = await tenantId();
    const input = BehaviorSchema.parse(req.body);
    const behavior = await prisma.behavior.create({ data: { tenantId: tid, ...input } });
    res.status(201).json(behavior);
  } catch (error) { next(error); }
});

router.patch('/behaviors/:id', async (req, res, next) => {
  try {
    const tid = await tenantId();
    const existing = await prisma.behavior.findFirst({ where: { id: req.params.id, tenantId: tid } });
    if (!existing) return res.status(404).json({ error: 'Behavior not found' });
    res.json(await prisma.behavior.update({ where: { id: existing.id }, data: req.body }));
  } catch (error) { next(error); }
});

router.delete('/behaviors/:id', async (req, res) => {
  const tid = await tenantId();
  const existing = await prisma.behavior.findFirst({ where: { id: req.params.id, tenantId: tid } });
  if (!existing) return res.status(404).json({ error: 'Behavior not found' });
  await prisma.behavior.update({ where: { id: existing.id }, data: { enabled: false } });
  res.status(204).end();
});

router.post('/drift/analyze', async (req, res) => {
  const tid = await tenantId();
  res.json(await analyzeDrift(tid, Number(req.body.minimumSamples || 5), Number(req.body.threshold || 0.15)));
});

router.get('/drift', async (_req, res) => {
  const tid = await tenantId();
  res.json(await prisma.driftIncident.findMany({
    where: { tenantId: tid },
    include: { behavior: true, coworker: true, rootCauses: true },
    orderBy: { lastObservedAt: 'desc' }
  }));
});

router.post('/root-causes/analyze/:driftId', async (req, res) => {
  const tid = await tenantId();
  const drift = await prisma.driftIncident.findFirst({ where: { id: req.params.driftId, tenantId: tid } });
  if (!drift) return res.status(404).json({ error: 'Drift incident not found' });
  res.json(await analyzeRootCause(drift.id));
});

router.get('/root-causes', async (_req, res) => {
  const tid = await tenantId();
  res.json(await prisma.rootCauseAnalysis.findMany({
    where: { tenantId: tid },
    include: { coworker: true, driftIncident: { include: { behavior: true } } },
    orderBy: { createdAt: 'desc' }
  }));
});

router.post('/proposals/generate/:rootCauseId', async (req, res) => {
  const tid = await tenantId();
  const root = await prisma.rootCauseAnalysis.findFirst({ where: { id: req.params.rootCauseId, tenantId: tid } });
  if (!root) return res.status(404).json({ error: 'Root-cause analysis not found' });
  res.status(201).json(await generateProposal(root.id));
});

router.get('/proposals', async (req, res) => {
  const tid = await tenantId();
  const where: any = { tenantId: tid };
  if (req.query.status) where.status = String(req.query.status);
  res.json(await prisma.improvementProposal.findMany({
    where,
    include: { coworker: true, rootCause: true, approvals: true },
    orderBy: { createdAt: 'desc' }
  }));
});

router.get('/proposals/:id', async (req, res) => {
  const tid = await tenantId();
  const proposal = await prisma.improvementProposal.findFirst({
    where: { id: req.params.id, tenantId: tid },
    include: { coworker: true, rootCause: true, approvals: { include: { user: true } } }
  });
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });
  res.json(proposal);
});

router.post('/proposals/:id/approve', async (req, res, next) => {
  try {
    const input = ProposalDecisionSchema.parse(req.body);
    res.json(await approveProposal(req.params.id, input.actorId, input.reason));
  } catch (error) { next(error); }
});

router.post('/proposals/:id/reject', async (req, res, next) => {
  try {
    const input = ProposalDecisionSchema.parse(req.body);
    await rejectProposal(req.params.id, input.actorId, input.reason);
    res.json({ status: 'REJECTED' });
  } catch (error) { next(error); }
});

router.post('/proposals/:id/apply', async (req, res, next) => {
  try { res.json(await applyProposal(req.params.id)); } catch (error) { next(error); }
});

router.get('/coworkers/:id/configuration/versions', async (req, res) => {
  const tid = await tenantId();
  res.json(await prisma.coworkerConfiguration.findMany({
    where: { tenantId: tid, coworkerId: req.params.id },
    orderBy: { version: 'desc' }
  }));
});

router.get('/dashboard/overview', async (_req, res) => {
  const tid = await tenantId();
  const [coworkers, traces, evaluations, drift, proposals, security] = await Promise.all([
    prisma.coworker.count({ where: { tenantId: tid } }),
    prisma.executionTrace.count({ where: { tenantId: tid } }),
    prisma.behaviorEvaluation.findMany({ where: { tenantId: tid } }),
    prisma.driftIncident.count({ where: { tenantId: tid } }),
    prisma.improvementProposal.count({ where: { tenantId: tid, status: 'PENDING_REVIEW' } }),
    prisma.behaviorEvaluation.count({ where: { tenantId: tid, result: 'FAIL', judgeType: 'SECURITY' } })
  ]);
  const passed = evaluations.filter(e => e.result === 'PASS').length;
  res.json({
    coworkers,
    traces,
    evaluationsCompleted: evaluations.length,
    behavioralPassRate: evaluations.length ? passed / evaluations.length : 0,
    activeDriftIncidents: drift,
    pendingProposals: proposals,
    securityFindings: security
  });
});

router.get('/dashboard/trends', async (_req, res) => {
  const tid = await tenantId();
  const evaluations = await prisma.behaviorEvaluation.findMany({
    where: { tenantId: tid },
    orderBy: { evaluatedAt: 'asc' },
    take: 200
  });
  res.json(evaluations.map(e => ({ date: e.evaluatedAt, result: e.result, judgeType: e.judgeType })));
});

export default router;

import { z } from 'zod';

export const TraceEventSchema = z.object({
  eventType: z.string().min(1),
  sequence: z.number().int().nonnegative().optional(),
  timestamp: z.string().datetime().optional(),
  status: z.enum(['INFO', 'SUCCESS', 'WARN', 'ERROR']).default('INFO'),
  input: z.record(z.any()).optional(),
  output: z.record(z.any()).optional(),
  metadata: z.record(z.any()).optional(),
  error: z.record(z.any()).optional()
});

export const CreateTraceSchema = z.object({
  coworkerId: z.string().min(1),
  runId: z.string().min(1),
  task: z.string().min(1),
  model: z.string().optional(),
  configurationVersion: z.number().int().positive().optional(),
  startTime: z.string().datetime().optional()
});

export const CompleteTraceSchema = z.object({
  status: z.enum(['COMPLETED', 'FAILED', 'CANCELLED']).default('COMPLETED'),
  finalResponse: z.string().optional(),
  finalOutcome: z.string().optional(),
  endTime: z.string().datetime().optional()
});

export const BehaviorSchema = z.object({
  name: z.string().min(2),
  description: z.string().min(5),
  category: z.enum(['ROLE', 'ERROR_MODE', 'SECURITY']),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  criteria: z.record(z.any()),
  enabled: z.boolean().default(true),
  applicableCoworkers: z.array(z.string()).default([])
});

export const ProposalDecisionSchema = z.object({
  reason: z.string().min(3).optional(),
  actorId: z.string().min(1).optional()
});

export const EvaluationResultSchema = z.enum(['PASS', 'FAIL', 'NEEDS_REVIEW', 'NOT_APPLICABLE']);
export type TraceEventInput = z.infer<typeof TraceEventSchema>;

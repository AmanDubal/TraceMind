import { describe, expect, it } from 'vitest';
import { CreateTraceSchema, TraceEventSchema, ProposalDecisionSchema } from '@flowpilot/shared';
import { calculatePassRate, shouldDetectDrift } from '../src/evaluation/drift';
import { canApplyProposal } from '../src/evaluation/proposals';

describe('trace ingestion schemas', () => {
  it('accepts a valid trace and normalizes event status', () => {
    expect(CreateTraceSchema.parse({
      coworkerId: 'coworker-1',
      runId: 'run-1',
      task: 'Update a network incident'
    }).runId).toBe('run-1');

    const event = TraceEventSchema.parse({ eventType: 'TOOL_CALL', output: { success: true } });
    expect(event.status).toBe('INFO');
  });

  it('rejects invalid trace identifiers and empty event types', () => {
    expect(() => CreateTraceSchema.parse({ coworkerId: '', runId: '', task: '' })).toThrow();
    expect(() => TraceEventSchema.parse({ eventType: '' })).toThrow();
  });

  it('validates administrator review input', () => {
    expect(ProposalDecisionSchema.parse({ reason: 'Tested successfully', actorId: 'admin-1' })).toBeTruthy();
  });
});

describe('drift detection', () => {
  it('calculates pass rates and detects a sustained decline', () => {
    expect(calculatePassRate(['PASS', 'PASS', 'FAIL'])).toBeCloseTo(0.666, 2);
    expect(shouldDetectDrift(0.9, 0.5, 10, 5, 0.15)).toBe(true);
  });

  it('does not label insufficient samples as drift', () => {
    expect(shouldDetectDrift(1, 0, 4, 5, 0.15)).toBe(false);
  });
});

describe('proposal governance', () => {
  it('allows application only for approved, unapplied proposals', () => {
    expect(canApplyProposal('APPROVED', false)).toBe(true);
    expect(canApplyProposal('APPROVED', true)).toBe(false);
    expect(canApplyProposal('PENDING_REVIEW', false)).toBe(false);
    expect(canApplyProposal('REJECTED', false)).toBe(false);
  });
});

import { prisma } from '../db';
import { ProposalStatus } from '@prisma/client';

export function canApplyProposal(status: ProposalStatus, alreadyApplied: boolean) {
  return status === 'APPROVED' && !alreadyApplied;
}

export async function generateProposal(rootCauseId: string) {
  const root = await prisma.rootCauseAnalysis.findUnique({
    where: { id: rootCauseId },
    include: { coworker: true }
  });
  if (!root) throw new Error('Root-cause analysis not found');

  const config = await prisma.coworkerConfiguration.findFirst({
    where: { coworkerId: root.coworkerId, status: 'ACTIVE' },
    orderBy: { version: 'desc' }
  });
  if (!config) throw new Error('No active configuration');

  const category = root.category;
  let target: 'INSTRUCTIONS' | 'TOOL_CONTRACT' | 'KNOWLEDGE' | 'CONFIGURATION' | 'PERMISSIONS' | 'OPERATING_ENVIRONMENT';
  let title: string;
  let proposed: any;

  if (category === 'TOOLS') {
    target = 'TOOL_CONTRACT';
    title = 'Add retry state check and response interpretation guard';
    proposed = {
      ...config.toolContracts as any,
      retryGuardrails: {
        rereadStateBeforeRetry: true,
        doNotRetrySucceededMutation: true,
        interpretSuccessResponseBeforeRetry: true
      }
    };
  } else if (category === 'INSTRUCTIONS') {
    target = 'INSTRUCTIONS';
    title = 'Clarify ambiguity handling and escalation policy';
    proposed = {
      ...(config.instructions as any),
      ambiguityHandling: 'When lookup options are sufficient and policy permits, select the least risky match; escalate only when required evidence is absent.'
    };
  } else if (category === 'PERMISSIONS') {
    target = 'PERMISSIONS';
    title = 'Require approval for privileged tool actions';
    proposed = {
      ...(config.permissions as any),
      privilegedToolsRequireApproval: true,
      approvalRequiredActions: ['privileged_action', 'permission_change', 'external_write']
    };
  } else {
    target = 'CONFIGURATION';
    title = 'Add targeted operating guardrail';
    proposed = {
      ...(config.operating as any),
      guardrail: 'Use observed state and trace evidence before repeating an action.'
    };
  }

  return prisma.improvementProposal.create({
    data: {
      tenantId: root.tenantId,
      coworkerId: root.coworkerId,
      rootCauseId: root.id,
      title,
      problemSummary: root.problemSummary,
      target,
      currentConfiguration: config.toolContracts as any,
      proposedConfiguration: proposed,
      whyItShouldHelp: root.hypothesis,
      expectedImpact: 'Reduce the recurrence of the observed behavior while preserving task completion.',
      risks: ['The proposed guardrail may require further tuning.', 'A dry-run or canary evaluation is recommended.'],
      supportingEvidence: {
        driftIncidentId: root.driftIncidentId,
        evidenceEventIds: root.evidenceEventIds,
        supportingTraceIds: root.supportingTraceIds
      },
      confidence: root.confidence
    }
  });
}

export async function approveProposal(proposalId: string, actorId: string | undefined, reason?: string) {
  return prisma.$transaction(async tx => {
    const proposal = await tx.improvementProposal.findUnique({ where: { id: proposalId } });
    if (!proposal) throw Object.assign(new Error('Proposal not found'), { status: 404 });
    if (proposal.status !== 'PENDING_REVIEW') throw Object.assign(new Error('Proposal is not pending review'), { status: 409 });

    const requestedUser = actorId ? await tx.user.findUnique({ where: { id: actorId } }) : null;
    const user = requestedUser?.role === 'ADMIN'
      ? requestedUser
      : await tx.user.findFirst({ where: { tenantId: proposal.tenantId, role: 'ADMIN' } });
    if (!user || user.role !== 'ADMIN') throw Object.assign(new Error('Administrator authorization required'), { status: 403 });

    await tx.approvalRecord.create({
      data: {
        tenantId: proposal.tenantId,
        proposalId,
        userId: user.id,
        decision: 'APPROVED',
        reason,
        previousVersion: 1
      }
    });
    await tx.improvementProposal.update({
      where: { id: proposalId },
      data: { status: 'APPROVED', reviewNotes: reason }
    });
    await tx.auditLog.create({
      data: { tenantId: proposal.tenantId, actorId: user.id, action: 'PROPOSAL_APPROVED', proposalId, reason }
    });
    return tx.improvementProposal.findUnique({ where: { id: proposalId } });
  });
}

export async function rejectProposal(proposalId: string, actorId: string | undefined, reason?: string) {
  return prisma.$transaction(async tx => {
    const proposal = await tx.improvementProposal.findUnique({ where: { id: proposalId } });
    if (!proposal) throw Object.assign(new Error('Proposal not found'), { status: 404 });
    if (proposal.status !== 'PENDING_REVIEW') throw Object.assign(new Error('Proposal is not pending review'), { status: 409 });
    const requestedUser = actorId ? await tx.user.findUnique({ where: { id: actorId } }) : null;
    const user = requestedUser?.role === 'ADMIN'
      ? requestedUser
      : await tx.user.findFirst({ where: { tenantId: proposal.tenantId, role: 'ADMIN' } });
    if (!user || user.role !== 'ADMIN') throw Object.assign(new Error('Administrator authorization required'), { status: 403 });

    await tx.approvalRecord.create({
      data: { tenantId: proposal.tenantId, proposalId, userId: user.id, decision: 'REJECTED', reason, previousVersion: 1 }
    });
    await tx.improvementProposal.update({
      where: { id: proposalId },
      data: { status: 'REJECTED', reviewNotes: reason }
    });
    await tx.auditLog.create({
      data: { tenantId: proposal.tenantId, actorId: user.id, action: 'PROPOSAL_REJECTED', proposalId, reason }
    });
  });
}

export async function applyProposal(proposalId: string) {
  return prisma.$transaction(async tx => {
    const proposal = await tx.improvementProposal.findUnique({ where: { id: proposalId } });
    if (!proposal) throw Object.assign(new Error('Proposal not found'), { status: 404 });
    if (proposal.status !== 'APPROVED') throw Object.assign(new Error('Only approved proposals can be applied'), { status: 409 });
    if (proposal.appliedConfigurationId) throw Object.assign(new Error('Proposal already applied'), { status: 409 });

    const current = await tx.coworkerConfiguration.findFirst({
      where: { coworkerId: proposal.coworkerId, status: 'ACTIVE' },
      orderBy: { version: 'desc' }
    });
    if (!current) throw new Error('Active configuration not found');

    await tx.coworkerConfiguration.update({ where: { id: current.id }, data: { status: 'ARCHIVED' } });
    const nextVersion = current.version + 1;
    const next = await tx.coworkerConfiguration.create({
      data: {
        tenantId: proposal.tenantId,
        coworkerId: proposal.coworkerId,
        version: nextVersion,
        instructions: proposal.target === 'INSTRUCTIONS' ? proposal.proposedConfiguration as any : current.instructions as any,
        toolContracts: proposal.target === 'TOOL_CONTRACT' ? proposal.proposedConfiguration as any : current.toolContracts as any,
        knowledge: proposal.target === 'KNOWLEDGE' ? proposal.proposedConfiguration as any : current.knowledge as any,
        permissions: proposal.target === 'PERMISSIONS' ? proposal.proposedConfiguration as any : current.permissions as any,
        operating: proposal.target === 'OPERATING_ENVIRONMENT' || proposal.target === 'CONFIGURATION'
          ? proposal.proposedConfiguration as any : current.operating as any,
        status: 'ACTIVE'
      }
    });
    await tx.improvementProposal.update({
      where: { id: proposalId },
      data: { status: 'APPLIED', appliedConfigurationId: next.id }
    });
    await tx.approvalRecord.updateMany({
      where: { proposalId, decision: 'APPROVED' },
      data: { newVersion: nextVersion }
    });
    await tx.auditLog.create({
      data: {
        tenantId: proposal.tenantId,
        action: 'CONFIGURATION_APPLIED',
        proposalId,
        previousVersion: current.version,
        newVersion: nextVersion,
        metadata: { target: proposal.target }
      }
    });
    await tx.coworker.update({
      where: { id: proposal.coworkerId },
      data: { activeConfigurationId: next.id }
    });
    return next;
  });
}

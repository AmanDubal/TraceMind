-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'OPERATOR', 'VIEWER');

-- CreateEnum
CREATE TYPE "CoworkerStatus" AS ENUM ('ACTIVE', 'PAUSED', 'RETIRED');

-- CreateEnum
CREATE TYPE "TraceStatus" AS ENUM ('RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TraceEventStatus" AS ENUM ('INFO', 'SUCCESS', 'WARN', 'ERROR');

-- CreateEnum
CREATE TYPE "BehaviorCategory" AS ENUM ('ROLE', 'ERROR_MODE', 'SECURITY');

-- CreateEnum
CREATE TYPE "Severity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "EvaluationResult" AS ENUM ('PASS', 'FAIL', 'NEEDS_REVIEW', 'NOT_APPLICABLE');

-- CreateEnum
CREATE TYPE "JudgeType" AS ENUM ('ROLE', 'ERROR_MODE', 'SECURITY');

-- CreateEnum
CREATE TYPE "DriftTrend" AS ENUM ('INCREASING', 'DECREASING', 'STABLE', 'INSUFFICIENT_DATA');

-- CreateEnum
CREATE TYPE "RootCauseCategory" AS ENUM ('INSTRUCTIONS', 'TOOLS', 'KNOWLEDGE', 'CONFIGURATION', 'PERMISSIONS', 'OPERATING_ENVIRONMENT');

-- CreateEnum
CREATE TYPE "ProposalTarget" AS ENUM ('INSTRUCTIONS', 'TOOL_CONTRACT', 'KNOWLEDGE', 'CONFIGURATION', 'PERMISSIONS', 'OPERATING_ENVIRONMENT');

-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'APPLIED', 'FAILED', 'ROLLED_BACK');

-- CreateTable
CREATE TABLE "Tenant" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'VIEWER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Coworker" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "status" "CoworkerStatus" NOT NULL DEFAULT 'ACTIVE',
    "activeConfigurationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Coworker_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CoworkerConfiguration" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "coworkerId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "instructions" JSONB NOT NULL,
    "toolContracts" JSONB NOT NULL,
    "knowledge" JSONB NOT NULL,
    "permissions" JSONB NOT NULL,
    "operating" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoworkerConfiguration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExecutionTrace" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "coworkerId" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "status" "TraceStatus" NOT NULL DEFAULT 'RUNNING',
    "model" TEXT,
    "configurationVersion" INTEGER NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3),
    "durationMs" INTEGER,
    "finalResponse" TEXT,
    "finalOutcome" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExecutionTrace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TraceEvent" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "traceId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "status" "TraceEventStatus" NOT NULL DEFAULT 'INFO',
    "input" JSONB,
    "output" JSONB,
    "metadata" JSONB,
    "error" JSONB,

    CONSTRAINT "TraceEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Behavior" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "BehaviorCategory" NOT NULL,
    "severity" "Severity" NOT NULL,
    "criteria" JSONB NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "applicableCoworkers" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Behavior_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BehaviorEvaluation" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "traceId" TEXT NOT NULL,
    "behaviorId" TEXT NOT NULL,
    "judgeType" "JudgeType" NOT NULL,
    "result" "EvaluationResult" NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "explanation" TEXT NOT NULL,
    "evidenceEventIds" JSONB NOT NULL,
    "evaluatorVersion" TEXT NOT NULL,
    "evaluatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BehaviorEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DriftIncident" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "coworkerId" TEXT NOT NULL,
    "behaviorId" TEXT NOT NULL,
    "baselinePassRate" DOUBLE PRECISION NOT NULL,
    "currentPassRate" DOUBLE PRECISION NOT NULL,
    "failureRate" DOUBLE PRECISION NOT NULL,
    "affectedTraceCount" INTEGER NOT NULL,
    "severity" "Severity" NOT NULL,
    "trend" "DriftTrend" NOT NULL,
    "firstDetectedAt" TIMESTAMP(3) NOT NULL,
    "lastObservedAt" TIMESTAMP(3) NOT NULL,
    "supportingTraceIds" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DriftIncident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RootCauseAnalysis" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "coworkerId" TEXT NOT NULL,
    "driftIncidentId" TEXT NOT NULL,
    "affectedBehaviorId" TEXT NOT NULL,
    "problemSummary" TEXT NOT NULL,
    "supportingTraceIds" JSONB NOT NULL,
    "evidenceEventIds" JSONB NOT NULL,
    "category" "RootCauseCategory" NOT NULL,
    "hypothesis" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "alternativeExplanations" JSONB NOT NULL,
    "recommendedInvestigation" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RootCauseAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImprovementProposal" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "coworkerId" TEXT NOT NULL,
    "rootCauseId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "problemSummary" TEXT NOT NULL,
    "target" "ProposalTarget" NOT NULL,
    "currentConfiguration" JSONB NOT NULL,
    "proposedConfiguration" JSONB NOT NULL,
    "whyItShouldHelp" TEXT NOT NULL,
    "expectedImpact" TEXT NOT NULL,
    "risks" JSONB NOT NULL,
    "supportingEvidence" JSONB NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "status" "ProposalStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "reviewNotes" TEXT,
    "appliedConfigurationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ImprovementProposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApprovalRecord" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "decision" "ProposalStatus" NOT NULL,
    "reason" TEXT,
    "previousVersion" INTEGER NOT NULL,
    "newVersion" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApprovalRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "proposalId" TEXT,
    "previousVersion" INTEGER,
    "newVersion" INTEGER,
    "reason" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_TraceRootCause" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_slug_key" ON "Tenant"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_tenantId_role_idx" ON "User"("tenantId", "role");

-- CreateIndex
CREATE INDEX "Coworker_tenantId_status_idx" ON "Coworker"("tenantId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Coworker_tenantId_name_key" ON "Coworker"("tenantId", "name");

-- CreateIndex
CREATE INDEX "CoworkerConfiguration_tenantId_coworkerId_version_idx" ON "CoworkerConfiguration"("tenantId", "coworkerId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "CoworkerConfiguration_coworkerId_version_key" ON "CoworkerConfiguration"("coworkerId", "version");

-- CreateIndex
CREATE INDEX "ExecutionTrace_tenantId_coworkerId_status_idx" ON "ExecutionTrace"("tenantId", "coworkerId", "status");

-- CreateIndex
CREATE INDEX "ExecutionTrace_startTime_idx" ON "ExecutionTrace"("startTime");

-- CreateIndex
CREATE UNIQUE INDEX "ExecutionTrace_tenantId_runId_key" ON "ExecutionTrace"("tenantId", "runId");

-- CreateIndex
CREATE INDEX "TraceEvent_tenantId_traceId_sequence_idx" ON "TraceEvent"("tenantId", "traceId", "sequence");

-- CreateIndex
CREATE UNIQUE INDEX "TraceEvent_traceId_sequence_key" ON "TraceEvent"("traceId", "sequence");

-- CreateIndex
CREATE INDEX "Behavior_tenantId_category_enabled_idx" ON "Behavior"("tenantId", "category", "enabled");

-- CreateIndex
CREATE UNIQUE INDEX "Behavior_tenantId_name_key" ON "Behavior"("tenantId", "name");

-- CreateIndex
CREATE INDEX "BehaviorEvaluation_tenantId_result_evaluatedAt_idx" ON "BehaviorEvaluation"("tenantId", "result", "evaluatedAt");

-- CreateIndex
CREATE INDEX "BehaviorEvaluation_behaviorId_result_idx" ON "BehaviorEvaluation"("behaviorId", "result");

-- CreateIndex
CREATE UNIQUE INDEX "BehaviorEvaluation_traceId_behaviorId_evaluatorVersion_key" ON "BehaviorEvaluation"("traceId", "behaviorId", "evaluatorVersion");

-- CreateIndex
CREATE INDEX "DriftIncident_tenantId_coworkerId_severity_idx" ON "DriftIncident"("tenantId", "coworkerId", "severity");

-- CreateIndex
CREATE INDEX "RootCauseAnalysis_tenantId_driftIncidentId_idx" ON "RootCauseAnalysis"("tenantId", "driftIncidentId");

-- CreateIndex
CREATE UNIQUE INDEX "ImprovementProposal_appliedConfigurationId_key" ON "ImprovementProposal"("appliedConfigurationId");

-- CreateIndex
CREATE INDEX "ImprovementProposal_tenantId_status_createdAt_idx" ON "ImprovementProposal"("tenantId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "ApprovalRecord_tenantId_proposalId_idx" ON "ApprovalRecord"("tenantId", "proposalId");

-- CreateIndex
CREATE INDEX "AuditLog_tenantId_createdAt_idx" ON "AuditLog"("tenantId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "_TraceRootCause_AB_unique" ON "_TraceRootCause"("A", "B");

-- CreateIndex
CREATE INDEX "_TraceRootCause_B_index" ON "_TraceRootCause"("B");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Coworker" ADD CONSTRAINT "Coworker_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CoworkerConfiguration" ADD CONSTRAINT "CoworkerConfiguration_coworkerId_fkey" FOREIGN KEY ("coworkerId") REFERENCES "Coworker"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExecutionTrace" ADD CONSTRAINT "ExecutionTrace_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExecutionTrace" ADD CONSTRAINT "ExecutionTrace_coworkerId_fkey" FOREIGN KEY ("coworkerId") REFERENCES "Coworker"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TraceEvent" ADD CONSTRAINT "TraceEvent_traceId_fkey" FOREIGN KEY ("traceId") REFERENCES "ExecutionTrace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Behavior" ADD CONSTRAINT "Behavior_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BehaviorEvaluation" ADD CONSTRAINT "BehaviorEvaluation_traceId_fkey" FOREIGN KEY ("traceId") REFERENCES "ExecutionTrace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BehaviorEvaluation" ADD CONSTRAINT "BehaviorEvaluation_behaviorId_fkey" FOREIGN KEY ("behaviorId") REFERENCES "Behavior"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriftIncident" ADD CONSTRAINT "DriftIncident_coworkerId_fkey" FOREIGN KEY ("coworkerId") REFERENCES "Coworker"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriftIncident" ADD CONSTRAINT "DriftIncident_behaviorId_fkey" FOREIGN KEY ("behaviorId") REFERENCES "Behavior"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RootCauseAnalysis" ADD CONSTRAINT "RootCauseAnalysis_coworkerId_fkey" FOREIGN KEY ("coworkerId") REFERENCES "Coworker"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RootCauseAnalysis" ADD CONSTRAINT "RootCauseAnalysis_driftIncidentId_fkey" FOREIGN KEY ("driftIncidentId") REFERENCES "DriftIncident"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImprovementProposal" ADD CONSTRAINT "ImprovementProposal_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImprovementProposal" ADD CONSTRAINT "ImprovementProposal_coworkerId_fkey" FOREIGN KEY ("coworkerId") REFERENCES "Coworker"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImprovementProposal" ADD CONSTRAINT "ImprovementProposal_rootCauseId_fkey" FOREIGN KEY ("rootCauseId") REFERENCES "RootCauseAnalysis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImprovementProposal" ADD CONSTRAINT "ImprovementProposal_appliedConfigurationId_fkey" FOREIGN KEY ("appliedConfigurationId") REFERENCES "CoworkerConfiguration"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "ImprovementProposal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_TraceRootCause" ADD CONSTRAINT "_TraceRootCause_A_fkey" FOREIGN KEY ("A") REFERENCES "ExecutionTrace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_TraceRootCause" ADD CONSTRAINT "_TraceRootCause_B_fkey" FOREIGN KEY ("B") REFERENCES "RootCauseAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;


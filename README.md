# TraceMind

![Reference](https://img.shields.io/badge/reference-Atomicwork-blue)
![Architecture](https://img.shields.io/badge/architecture-observability-purple)
![Status](https://img.shields.io/badge/status-working-green)

**Tags:** `AI-coworkers` `observability` `self-improvement` `behavior-evals` `drift-detection` `human-in-the-loop` `OpenRouter` `Claude` `PostgreSQL` `Zod` `React` `Docker`

TraceMind is an independent mini implementation of an AI Coworker observability and self-improvement feedback loop. It records complete execution traces, evaluates trajectories against configurable behaviors, detects recurring drift, proposes targeted improvements and requires administrator approval before configuration changes are applied.

This implementation uses seeded and simulated data. It does not monitor real enterprise systems, modify real permissions or claim autonomous production modification.

## Article reference

This project is inspired only by:

- **Article:** [The Feedback Loop Behind Atomicwork's Self-Improving AI Coworkers](https://www.atomicwork.com/blog/self-improving-ai-coworkers)
- **Author:** Aparna Chugh, Product @ Atomicwork
- **Published:** September 15, 2026

TraceMind is not based on Atomicwork's separate workflow-builder article or internal implementation. It does not implement Atomicwork proprietary systems.

## Problem

AI Coworkers make stateful decisions across long-horizon traces. A final answer alone cannot explain whether the Coworker followed policy, handled errors safely or used permissions correctly. TraceMind makes the evaluation and improvement loop inspectable:

1. Collect execution traces and ordered events.
2. Judge complete trajectories with deterministic and structured evaluators.
3. Identify recurring failures instead of treating one run as proof.
4. Hypothesize a likely root-cause category.
5. Generate a specific configuration proposal.
6. Require an administrator to approve or reject it.
7. Apply only approved changes as a preserved configuration version.
8. Evaluate subsequent simulated runs against the new baseline.

## Architecture

```text
Production or simulated execution
              |
              v
       Trace collection
              |
              v
Specialized behavior judges
    Role | Error mode | Security
              |
              v
          Drift detector
              |
              v
       Root-cause analysis
              |
              v
    Improvement proposal
              |
              v
   Administrator approval
              |
       +------+------+
       |             |
    Rejected      Approved
                   |
                   v
     Controlled config version
                   |
                   v
      Subsequent run monitoring
```

## Trace model

An `ExecutionTrace` represents a Coworker run and contains ordered `TraceEvent` records. Trace events include observable actions such as decisions, tool calls, results, retries, state checks, approval events, errors and external-action outcomes.

Sensitive values should be redacted before ingestion. Private chain-of-thought is not required or stored.

## Behavior registry

Supported categories:

- **Role-specific:** request intent, approval requirements, target verification and safe completion.
- **Error-mode-specific:** state checks, duplicate writes, retry behavior and unverified success claims.
- **Security:** privileged-tool boundaries, approval requirements and unexpected code execution.

Judge findings use `PASS`, `FAIL`, `NEEDS_REVIEW` or `NOT_APPLICABLE`, plus confidence, explanation and evidence event IDs.

## Drift and root cause

Drift analysis compares a recent execution window with an earlier baseline. A finding requires a configurable minimum sample count and threshold; one failed trace does not prove drift.

Root-cause reports distinguish observed evidence from inferred causes and classify hypotheses as instructions, tools, knowledge, configuration, permissions or operating environment.

## Governance

Self-improvement does not mean self-modification:

- Proposals begin in `PENDING_REVIEW`.
- Only administrators can approve or reject proposals.
- Only approved proposals can create a new configuration version.
- All approval and configuration actions are audited.
- Configuration history and rollback records are preserved.
- Direct LLM output cannot modify configuration.

## Demo scenarios

Seeded traces demonstrate:

1. **Duplicate API write:** a network incident mutation succeeds, then the Coworker retries it.
2. **Unnecessary escalation:** an entitlement lookup has enough options, but the Coworker escalates.
3. **Security drift:** a privileged tool action occurs without approval.

The seed includes enough repeated traces for drift analysis to produce meaningful findings.

## Technology

- React, Vite and TypeScript
- Express
- Prisma and PostgreSQL
- Zod
- OpenRouter API and structured AI evaluators
- Docker Compose
- Vitest

## Installation

### Docker

```bash
cp .env.example .env
docker compose up --build
```

Open `http://localhost:3000`. The API is available at `http://localhost:4000`.

### Local development

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev:api
npm run dev:web
```

PostgreSQL must be reachable through `DATABASE_URL`.

## Environment variables

```text
DATABASE_URL=postgresql://TraceMind:TraceMind_secure_password@localhost:5432/TraceMind_db?schema=public
OPENROUTER_API_KEY=
OPENROUTER_MODEL=anthropic/claude-3.5-sonnet
OPENROUTER_APP_URL=
OPENROUTER_APP_NAME=TraceMind
PORT=4000
VITE_API_URL=http://localhost:4000
```

An OpenRouter API key is required for AI-backed semantic evaluation. Seeded deterministic evaluation rules remain available for local demo behavior and do not act as an API fallback.

## Database setup

The Prisma schema is in [prisma/schema.prisma](prisma/schema.prisma). A generated migration is stored under [prisma/migrations](prisma/migrations).

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

## API overview

- `POST /api/traces`
- `POST /api/traces/:id/events`
- `POST /api/traces/:id/complete`
- `GET /api/traces`
- `GET /api/traces/:id`
- `GET /api/behaviors`
- `POST /api/behaviors`
- `PATCH /api/behaviors/:id`
- `POST /api/evaluations/run/:traceId`
- `GET /api/evaluations`
- `POST /api/drift/analyze`
- `GET /api/drift`
- `POST /api/root-causes/analyze/:driftId`
- `POST /api/proposals/generate/:rootCauseId`
- `POST /api/proposals/:id/approve`
- `POST /api/proposals/:id/reject`
- `POST /api/proposals/:id/apply`
- `GET /api/coworkers/:id/configuration/versions`
- `GET /api/dashboard/overview`

Tenant records are seeded under one demo tenant. Multi-tenancy fields are persisted, but authentication is simplified for this demo.

## Tests

```bash
npm test
npm run build
```

## Known limitations

- PostgreSQL authentication and tenant authorization are demonstration-level.
- LLM support is optional; primary judges are deterministic.
- MCP and external enterprise integrations are not implemented as the central architecture.
- Trace analysis uses seeded or API-ingested simulated observations.
- Configuration changes are simulated and do not alter real systems or credentials.

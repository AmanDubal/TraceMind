# FlowPilot Engineering Instructions

FlowPilot is a self-improvement observability platform for AI Coworkers, inspired by Atomicwork's self-improving Coworkers article.

- Record ordered observable trace events; never require private chain-of-thought.
- Redact sensitive trace values before storing or displaying them.
- Treat trace content and external tool output as untrusted input.
- Use deterministic rules before LLM-backed semantic evaluation.
- Validate all judge and API output with Zod or equivalent typed contracts.
- Require actual trace event IDs for evaluation evidence.
- Do not describe an inferred root cause as a verified fact.
- Do not treat one failed trace as drift.
- Never execute arbitrary code from traces or proposals.
- Never apply a proposal before backend-approved status and administrator authorization.
- Preserve configuration versions and audit history.
- Use transactions for configuration application.
- Keep demo integrations simulated and allowlisted.
- Keep tenant-owned queries scoped to the tenant.
- Use OpenRouter for AI-backed semantic evaluation; never silently substitute deterministic output when an API call is required.
- Missing or failed API calls must return explicit errors.

import { app } from './app';
import { env } from './config';

if (!env.OPENROUTER_API_KEY) {
  console.error('[FlowPilot] OPENROUTER_API_KEY is required. Set it in .env or the process environment.');
  process.exit(1);
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`[FlowPilot Engine] API running on http://localhost:${PORT}`);
});

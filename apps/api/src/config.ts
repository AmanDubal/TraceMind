import dotenv from 'dotenv';
dotenv.config();
export const env = {
  PORT: process.env.PORT || '4000',
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://flowpilot:flowpilot_secure_password@localhost:5432/flowpilot_db?schema=public',
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY || '',
  OPENROUTER_MODEL: process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-sonnet',
  OPENROUTER_APP_URL: process.env.OPENROUTER_APP_URL || '',
  OPENROUTER_APP_NAME: process.env.OPENROUTER_APP_NAME || 'FlowPilot'
};

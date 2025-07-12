// filepath: utils/validateEnv.ts
const requiredEnvVars = [
  'JWT_SECRET',
  'NEXT_PUBLIC_API_URL',
  'OPENAI_API_KEY',
];

export function validateEnv() {
  const missingVars = requiredEnvVars.filter((key) => !process.env[key]);
  if (missingVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
  }
}
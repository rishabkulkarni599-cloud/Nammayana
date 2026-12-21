import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Transbackend/.env as primary source of truth
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
// Also check backend/.env if present (does not overwrite existing vars)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function ensureSupabaseParams(url) {
  if (!url) return '';
  if (!url.includes('supabase.com')) return url;
  const separator = url.includes('?') ? '&' : '?';
  const extras = [];
  if (!url.includes('connect_timeout=')) extras.push('connect_timeout=30');
  if (!url.includes('sslmode=')) extras.push('sslmode=require');
  return extras.length ? `${url}${separator}${extras.join('&')}` : url;
}

if (process.env.DATABASE_URL) {
  process.env.DATABASE_URL = ensureSupabaseParams(process.env.DATABASE_URL);
}
if (process.env.DIRECT_URL) {
  process.env.DIRECT_URL = ensureSupabaseParams(process.env.DIRECT_URL);
}

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  directUrl: process.env.DIRECT_URL || '',
  corsOrigins: process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
    : ['*'],
  osrmBaseUrl: process.env.OSRM_BASE_URL || 'https://router.project-osrm.org',
  nominatimBaseUrl: process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
};

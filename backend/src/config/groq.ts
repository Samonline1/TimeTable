import axios from 'axios';
import { env } from './env';

export const groqHttp = axios.create({
  baseURL: 'https://api.groq.com/openai/v1',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function isGroqConfigured(): boolean {
  return Boolean(env.GROQ_API_KEY && env.GROQ_API_KEY.trim().length > 0);
}

import mongoose from 'mongoose';
import './dns.js';
import { env } from './env.js';

let connecting;

// The promise is reused, so serverless calls on Vercel share one connection.
export function connectDB() {
  connecting ??= mongoose
    .connect(env.mongoUri, { serverSelectionTimeoutMS: 8000 })
    .catch((error) => {
      connecting = undefined;
      throw error;
    });
  return connecting;
}

import { config } from 'dotenv';
// This project's .env wins over machine-level variables (e.g. a global DATABASE_URL for another project).
// On Vercel there is no .env file, so the project's environment variables are used as they are.
config({ quiet: true, override: true });
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';
import { env } from './config/env';

/**
 * Entry point for `pnpm dev`/`start` and for Vercel. Vercel's NestJS support looks for the
 * NestFactory import in this file, so the app is created here; security setup lives in configureApp.
 */
async function main() {
  env(); // fail fast on bad configuration
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true, bodyParser: false, rawBody: true });
  app.useLogger(app.get(Logger));
  configureApp(app);
  await app.listen(env().PORT);
}

void main();

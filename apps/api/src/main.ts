import 'reflect-metadata';
import { BadRequestException, ValidationPipe, type ValidationError } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';
import { env } from './env.js';

const firstMessage = (errors: ValidationError[]): string => {
  const [error] = errors;
  return error.constraints ? Object.values(error.constraints)[0] : firstMessage(error.children ?? []);
};

const app = await NestFactory.create<NestExpressApplication>(AppModule);
app.setGlobalPrefix('api');
app.set('trust proxy', env.trustProxy);
app.disable('x-powered-by');
app.use(cookieParser());
app.useStaticAssets(env.uploadDir, {
  prefix: '/api/uploads',
  index: false,
  maxAge: '30d',
  immutable: true,
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
});
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    transform: true,
    stopAtFirstError: true,
    exceptionFactory: (errors) => new BadRequestException(firstMessage(errors)),
  }),
);
app.enableShutdownHooks();
await app.listen(env.port);
console.log(`API prête : http://localhost:${env.port}/api`);

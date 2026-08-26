import { Server } from 'node:http';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

export interface TestContext {
  app: INestApplication;
  prisma: PrismaService;
  /** Typed HTTP server to hand to supertest. */
  server: Server;
  /** Ready-to-use `Bearer <token>` value for the seeded demo user. */
  token: string;
}

const DEMO_EMAIL = 'admin@example.com';
const DEMO_PASSWORD = 'Admin123!';

/**
 * Boots the real application — same modules, pipes and filters as production —
 * against the database in DATABASE_URL, and signs the demo user in.
 */
export async function createTestContext(): Promise<TestContext> {
  const moduleRef: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  const prisma = app.get(PrismaService);
  await ensureDemoUser(prisma);

  const server = app.getHttpServer() as Server;

  const response = await request(server)
    .post('/auth/login')
    .send({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
    .expect(200);

  return { app, prisma, server, token: `Bearer ${response.body.accessToken}` };
}

export async function ensureDemoUser(prisma: PrismaService): Promise<void> {
  const { hash } = await import('@node-rs/argon2');
  const passwordHash = await hash(DEMO_PASSWORD);

  await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: { passwordHash },
    create: { email: DEMO_EMAIL, passwordHash },
  });
}

export { DEMO_EMAIL, DEMO_PASSWORD };

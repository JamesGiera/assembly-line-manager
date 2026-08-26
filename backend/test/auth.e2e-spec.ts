import { Server } from 'node:http';
import request from 'supertest';
import { DEMO_EMAIL, DEMO_PASSWORD, TestContext, createTestContext } from './test-app';

describe('Auth (e2e)', () => {
  let context: TestContext;
  let server: Server;

  beforeAll(async () => {
    context = await createTestContext();
    server = context.server;
  });

  afterAll(async () => {
    await context.app.close();
  });

  describe('POST /auth/login', () => {
    it('returns a token and the user profile for valid credentials', async () => {
      const response = await request(server)
        .post('/auth/login')
        .send({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
        .expect(200);

      expect(response.body.accessToken).toEqual(expect.any(String));
      expect(response.body.user).toEqual({ id: expect.any(Number), email: DEMO_EMAIL });
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('rejects a wrong password with 401 and a generic message', async () => {
      const response = await request(server)
        .post('/auth/login')
        .send({ email: DEMO_EMAIL, password: 'DefinitelyWrong1!' })
        .expect(401);

      expect(response.body.message).toBe('Invalid email or password');
    });

    it('gives the same generic message for an unknown email (no account enumeration)', async () => {
      const response = await request(server)
        .post('/auth/login')
        .send({ email: 'nobody@example.com', password: DEMO_PASSWORD })
        .expect(401);

      expect(response.body.message).toBe('Invalid email or password');
    });

    it('rejects a malformed payload with 400', async () => {
      await request(server)
        .post('/auth/login')
        .send({ email: 'not-an-email', password: 'short' })
        .expect(400);
    });
  });

  describe('GET /auth/me', () => {
    it('returns the current user for a valid token', async () => {
      const response = await request(server)
        .get('/auth/me')
        .set('Authorization', context.token)
        .expect(200);

      expect(response.body.email).toBe(DEMO_EMAIL);
    });

    it('rejects a request without a token', async () => {
      await request(server).get('/auth/me').expect(401);
    });

    it('rejects a garbage token', async () => {
      await request(server).get('/auth/me').set('Authorization', 'Bearer not.a.jwt').expect(401);
    });
  });

  describe('business endpoints are protected', () => {
    it.each([
      ['get', '/products'],
      ['get', '/assembly-lines'],
      ['get', '/workstations'],
      ['get', '/assembly-lines/1/workstations'],
    ])('%s %s requires authentication', async (method, path) => {
      await request(server)[method as 'get'](path).expect(401);
    });
  });
});

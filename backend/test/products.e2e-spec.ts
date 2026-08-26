import { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { TestContext, createTestContext } from './test-app';

describe('Products (e2e)', () => {
  let context: TestContext;
  let server: Server;
  let prisma: PrismaService;
  let auth: string;

  beforeAll(async () => {
    context = await createTestContext();
    server = context.server;
    prisma = context.prisma;
    auth = context.token;
  });

  beforeEach(async () => {
    await prisma.truncateAll();
  });

  afterAll(async () => {
    await prisma.truncateAll();
    await context.app.close();
  });

  const create = (name: string) =>
    request(server).post('/products').set('Authorization', auth).send({ name });

  it('creates a product', async () => {
    const response = await create('8DAB').expect(201);

    expect(response.body).toMatchObject({
      id: expect.any(Number),
      name: '8DAB',
      assemblyLineCount: 0,
    });
  });

  it('trims the name and rejects a blank one', async () => {
    const response = await create('  Simosec  ').expect(201);
    expect(response.body.name).toBe('Simosec');

    await create('   ').expect(400);
  });

  it('rejects unknown properties in the payload', async () => {
    await request(server)
      .post('/products')
      .set('Authorization', auth)
      .send({ name: 'NXPlus C', isAdmin: true })
      .expect(400);
  });

  it('rejects a duplicate name with 409', async () => {
    await create('8DJH').expect(201);
    await create('8DJH').expect(409);
  });

  it('lists products ordered by name', async () => {
    await create('Simosec').expect(201);
    await create('8DAB').expect(201);

    const response = await request(server).get('/products').set('Authorization', auth).expect(200);

    expect(response.body.map((product: { name: string }) => product.name)).toEqual([
      '8DAB',
      'Simosec',
    ]);
  });

  it('reads a single product and 404s on an unknown id', async () => {
    const created = await create('8DAB').expect(201);

    await request(server)
      .get(`/products/${created.body.id}`)
      .set('Authorization', auth)
      .expect(200);

    await request(server).get('/products/999999').set('Authorization', auth).expect(404);
  });

  it('rejects a non numeric id with 400', async () => {
    await request(server).get('/products/not-a-number').set('Authorization', auth).expect(400);
  });

  it('updates a product', async () => {
    const created = await create('8DAB').expect(201);

    const response = await request(server)
      .patch(`/products/${created.body.id}`)
      .set('Authorization', auth)
      .send({ name: '8DAB rev B' })
      .expect(200);

    expect(response.body.name).toBe('8DAB rev B');
  });

  it('deletes a product that has no assembly lines', async () => {
    const created = await create('8DAB').expect(201);

    await request(server)
      .delete(`/products/${created.body.id}`)
      .set('Authorization', auth)
      .expect(204);

    await request(server)
      .get(`/products/${created.body.id}`)
      .set('Authorization', auth)
      .expect(404);
  });

  it('refuses to delete a product that still has assembly lines', async () => {
    const product = await create('8DAB').expect(201);
    await request(server)
      .post('/assembly-lines')
      .set('Authorization', auth)
      .send({ name: 'Convey line', productId: product.body.id })
      .expect(201);

    const response = await request(server)
      .delete(`/products/${product.body.id}`)
      .set('Authorization', auth)
      .expect(409);

    expect(response.body.message).toContain('still has 1 assembly line');
  });
});

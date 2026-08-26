import { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { TestContext, createTestContext } from './test-app';

describe('Assembly lines (e2e)', () => {
  let context: TestContext;
  let server: Server;
  let prisma: PrismaService;
  let auth: string;

  let productA: number;
  let productB: number;

  beforeAll(async () => {
    context = await createTestContext();
    server = context.server;
    prisma = context.prisma;
    auth = context.token;
  });

  beforeEach(async () => {
    await prisma.truncateAll();

    const a = await prisma.product.create({ data: { name: '8DAB' } });
    const b = await prisma.product.create({ data: { name: 'Simosec' } });
    productA = a.id;
    productB = b.id;
  });

  afterAll(async () => {
    await prisma.truncateAll();
    await context.app.close();
  });

  const createLine = (body: Record<string, unknown>) =>
    request(server).post('/assembly-lines').set('Authorization', auth).send(body);

  it('creates an assembly line, active by default', async () => {
    const response = await createLine({ name: 'Convey line', productId: productA }).expect(201);

    expect(response.body).toMatchObject({
      name: 'Convey line',
      active: true,
      productId: productA,
      product: { id: productA, name: '8DAB' },
      workstationCount: 0,
    });
  });

  it('requires name and productId', async () => {
    await createLine({ productId: productA }).expect(400);
    await createLine({ name: 'Convey line' }).expect(400);
  });

  it('rejects an unknown productId with 400', async () => {
    await createLine({ name: 'Convey line', productId: 999999 }).expect(400);
  });

  it('rejects a duplicate name within the same product but allows it across products', async () => {
    await createLine({ name: 'Convey line', productId: productA }).expect(201);
    await createLine({ name: 'Convey line', productId: productA }).expect(409);
    await createLine({ name: 'Convey line', productId: productB }).expect(201);
  });

  describe('filtering', () => {
    beforeEach(async () => {
      await createLine({ name: 'Convey line', productId: productA, active: true }).expect(201);
      await createLine({ name: 'Testing line', productId: productA, active: false }).expect(201);
      await createLine({ name: 'Manual line', productId: productB, active: true }).expect(201);
    });

    const list = (query: string) =>
      request(server).get(`/assembly-lines${query}`).set('Authorization', auth);

    it('returns everything without filters', async () => {
      const response = await list('').expect(200);
      expect(response.body).toHaveLength(3);
    });

    it('filters by productId', async () => {
      const response = await list(`?productId=${productA}`).expect(200);

      expect(response.body).toHaveLength(2);
      expect(
        response.body.every((line: { productId: number }) => line.productId === productA),
      ).toBe(true);
    });

    it('filters by active', async () => {
      const active = await list('?active=true').expect(200);
      expect(active.body.map((line: { name: string }) => line.name).sort()).toEqual([
        'Convey line',
        'Manual line',
      ]);

      const inactive = await list('?active=false').expect(200);
      expect(inactive.body.map((line: { name: string }) => line.name)).toEqual(['Testing line']);
    });

    it('combines both filters', async () => {
      const response = await list(`?productId=${productA}&active=true`).expect(200);

      expect(response.body.map((line: { name: string }) => line.name)).toEqual(['Convey line']);
    });

    it('rejects a non boolean active value', async () => {
      await list('?active=maybe').expect(400);
    });

    it('rejects an unknown query parameter', async () => {
      await list('?somethingElse=1').expect(400);
    });
  });

  it('updates name, product and active flag', async () => {
    const created = await createLine({ name: 'Convey line', productId: productA }).expect(201);

    const response = await request(server)
      .patch(`/assembly-lines/${created.body.id}`)
      .set('Authorization', auth)
      .send({ name: 'Convey line 2', productId: productB, active: false })
      .expect(200);

    expect(response.body).toMatchObject({
      name: 'Convey line 2',
      productId: productB,
      active: false,
    });
  });

  it('404s when updating an unknown line', async () => {
    await request(server)
      .patch('/assembly-lines/999999')
      .set('Authorization', auth)
      .send({ active: false })
      .expect(404);
  });

  it('deletes a line and its allocations, keeping the workstations', async () => {
    const line = await createLine({ name: 'Convey line', productId: productA }).expect(201);
    const workstation = await prisma.workstation.create({
      data: { shortName: 'LW-01', name: 'Laser welding', pcName: 'PC-LW-01' },
    });

    await request(server)
      .post(`/assembly-lines/${line.body.id}/workstations`)
      .set('Authorization', auth)
      .send({ workstationId: workstation.id })
      .expect(201);

    await request(server)
      .delete(`/assembly-lines/${line.body.id}`)
      .set('Authorization', auth)
      .expect(204);

    await expect(
      prisma.assemblyLineWorkstation.count({ where: { assemblyLineId: line.body.id } }),
    ).resolves.toBe(0);
    await expect(
      prisma.workstation.findUnique({ where: { id: workstation.id } }),
    ).resolves.not.toBeNull();
  });

  it('404s when deleting an unknown line', async () => {
    await request(server).delete('/assembly-lines/999999').set('Authorization', auth).expect(404);
  });
});

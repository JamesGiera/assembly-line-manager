import { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { TestContext, createTestContext } from './test-app';

describe('Workstations (e2e)', () => {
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

  const create = (body: Record<string, unknown>) =>
    request(server).post('/workstations').set('Authorization', auth).send(body);

  const valid = { shortName: 'LW-01', name: 'Laser welding', pcName: 'PC-LW-01' };

  it('creates a workstation', async () => {
    const response = await create(valid).expect(201);

    expect(response.body).toMatchObject({ ...valid, allocationCount: 0 });
  });

  it('requires shortName, name and pcName', async () => {
    await create({ name: 'Laser welding', pcName: 'PC-LW-01' }).expect(400);
    await create({ shortName: 'LW-01', pcName: 'PC-LW-01' }).expect(400);
    await create({ shortName: 'LW-01', name: 'Laser welding' }).expect(400);
  });

  it('rejects a duplicate shortName with 409', async () => {
    await create(valid).expect(201);
    await create({ ...valid, name: 'Another one' }).expect(409);
  });

  it('lists workstations ordered by name', async () => {
    await create(valid).expect(201);
    await create({ shortName: 'DA-01', name: 'Drive assembly', pcName: 'PC-DA-01' }).expect(201);

    const response = await request(server)
      .get('/workstations')
      .set('Authorization', auth)
      .expect(200);

    expect(response.body.map((row: { name: string }) => row.name)).toEqual([
      'Drive assembly',
      'Laser welding',
    ]);
  });

  it('updates a workstation', async () => {
    const created = await create(valid).expect(201);

    const response = await request(server)
      .patch(`/workstations/${created.body.id}`)
      .set('Authorization', auth)
      .send({ pcName: 'PC-LW-02' })
      .expect(200);

    expect(response.body).toMatchObject({ shortName: 'LW-01', pcName: 'PC-LW-02' });
  });

  it('deletes an unallocated workstation and 404s afterwards', async () => {
    const created = await create(valid).expect(201);

    await request(server)
      .delete(`/workstations/${created.body.id}`)
      .set('Authorization', auth)
      .expect(204);

    await request(server)
      .get(`/workstations/${created.body.id}`)
      .set('Authorization', auth)
      .expect(404);
  });
});

import { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { TestContext, createTestContext } from './test-app';

describe('Allocations (e2e)', () => {
  let context: TestContext;
  let server: Server;
  let prisma: PrismaService;
  let auth: string;

  let lineId: number;
  let otherLineId: number;
  /** Workstation ids in creation order: laser, manual, drive, inspection. */
  let ws: number[];

  beforeAll(async () => {
    context = await createTestContext();
    server = context.server;
    prisma = context.prisma;
    auth = context.token;
  });

  beforeEach(async () => {
    await prisma.truncateAll();

    const product = await prisma.product.create({ data: { name: '8DAB' } });
    const line = await prisma.assemblyLine.create({
      data: { name: 'Convey line', productId: product.id },
    });
    const otherLine = await prisma.assemblyLine.create({
      data: { name: 'Manual line', productId: product.id },
    });
    lineId = line.id;
    otherLineId = otherLine.id;

    ws = [];
    for (const definition of [
      { shortName: 'LW-01', name: 'Laser welding', pcName: 'PC-LW-01' },
      { shortName: 'MW-01', name: 'Manual welding', pcName: 'PC-MW-01' },
      { shortName: 'DA-01', name: 'Drive assembly', pcName: 'PC-DA-01' },
      { shortName: 'FI-01', name: 'Final inspection', pcName: 'PC-FI-01' },
    ]) {
      const created = await prisma.workstation.create({ data: definition });
      ws.push(created.id);
    }
  });

  afterAll(async () => {
    await prisma.truncateAll();
    await context.app.close();
  });

  const allocate = (workstationId: number, line = lineId) =>
    request(server)
      .post(`/assembly-lines/${line}/workstations`)
      .set('Authorization', auth)
      .send({ workstationId });

  const list = (line = lineId) =>
    request(server).get(`/assembly-lines/${line}/workstations`).set('Authorization', auth);

  const reorder = (workstationIds: number[], line = lineId) =>
    request(server)
      .put(`/assembly-lines/${line}/workstations/reorder`)
      .set('Authorization', auth)
      .send({ workstationIds });

  const ids = (body: { workstationId: number }[]) => body.map((row) => row.workstationId);
  const positions = (body: { position: number }[]) => body.map((row) => row.position);

  describe('allocate', () => {
    it('appends workstations and assigns consecutive positions', async () => {
      await allocate(ws[0]).expect(201);
      await allocate(ws[1]).expect(201);
      const response = await allocate(ws[2]).expect(201);

      expect(ids(response.body)).toEqual([ws[0], ws[1], ws[2]]);
      expect(positions(response.body)).toEqual([1, 2, 3]);
    });

    it('returns the workstation details with each allocation', async () => {
      const response = await allocate(ws[0]).expect(201);

      expect(response.body[0]).toEqual({
        workstationId: ws[0],
        position: 1,
        shortName: 'LW-01',
        name: 'Laser welding',
        pcName: 'PC-LW-01',
      });
    });

    it('rejects a duplicate allocation with 409', async () => {
      await allocate(ws[0]).expect(201);
      const response = await allocate(ws[0]).expect(409);

      expect(response.body.message).toContain('already allocated');
      await expect(
        prisma.assemblyLineWorkstation.count({ where: { assemblyLineId: lineId } }),
      ).resolves.toBe(1);
    });

    it('rejects a workstation that does not exist', async () => {
      await allocate(999999).expect(400);
    });

    it('404s for an unknown assembly line', async () => {
      await allocate(ws[0], 999999).expect(404);
    });

    it('rejects a malformed body', async () => {
      await request(server)
        .post(`/assembly-lines/${lineId}/workstations`)
        .set('Authorization', auth)
        .send({ workstationId: 'five' })
        .expect(400);
    });

    it('allows the same workstation on two different lines', async () => {
      await allocate(ws[0]).expect(201);
      await allocate(ws[0], otherLineId).expect(201);

      await expect(
        prisma.assemblyLineWorkstation.count({ where: { workstationId: ws[0] } }),
      ).resolves.toBe(2);
    });
  });

  describe('reorder', () => {
    beforeEach(async () => {
      for (const id of ws) {
        await allocate(id).expect(201);
      }
    });

    it('rewrites the order and keeps positions contiguous', async () => {
      const desired = [ws[3], ws[1], ws[0], ws[2]];
      const response = await reorder(desired).expect(200);

      expect(ids(response.body)).toEqual(desired);
      expect(positions(response.body)).toEqual([1, 2, 3, 4]);
    });

    it('persists the new order across a fresh read', async () => {
      const desired = [ws[2], ws[3], ws[0], ws[1]];
      await reorder(desired).expect(200);

      const response = await list().expect(200);
      expect(ids(response.body)).toEqual(desired);
    });

    it('handles a plain swap of two neighbours despite the unique position constraint', async () => {
      const desired = [ws[1], ws[0], ws[2], ws[3]];
      const response = await reorder(desired).expect(200);

      expect(ids(response.body)).toEqual(desired);
    });

    it('rejects a workstation that is not allocated to the line', async () => {
      const outsider = await prisma.workstation.create({
        data: { shortName: 'XX-01', name: 'Outsider', pcName: 'PC-XX-01' },
      });

      const response = await reorder([...ws, outsider.id]).expect(400);
      expect(response.body.message).toContain('not allocated');
    });

    it('rejects a list that omits an allocated workstation', async () => {
      const response = await reorder([ws[0], ws[1]]).expect(400);

      expect(response.body.message).toContain('Missing');
    });

    it('rejects duplicates inside the payload', async () => {
      await reorder([ws[0], ws[0], ws[1], ws[2]]).expect(400);
    });

    it('rejects an empty list', async () => {
      await reorder([]).expect(400);
    });

    it('leaves the previous order untouched when it fails', async () => {
      const before = ids((await list().expect(200)).body);
      await reorder([ws[0], ws[1]]).expect(400);

      expect(ids((await list().expect(200)).body)).toEqual(before);
    });

    it('404s for an unknown assembly line', async () => {
      await reorder([ws[0]], 999999).expect(404);
    });
  });

  describe('deallocate', () => {
    beforeEach(async () => {
      for (const id of ws) {
        await allocate(id).expect(201);
      }
    });

    it('removes an allocation and closes the gap in the ordering', async () => {
      const response = await request(server)
        .delete(`/assembly-lines/${lineId}/workstations/${ws[1]}`)
        .set('Authorization', auth)
        .expect(200);

      expect(ids(response.body)).toEqual([ws[0], ws[2], ws[3]]);
      expect(positions(response.body)).toEqual([1, 2, 3]);
    });

    it('keeps the workstation itself', async () => {
      await request(server)
        .delete(`/assembly-lines/${lineId}/workstations/${ws[1]}`)
        .set('Authorization', auth)
        .expect(200);

      await expect(prisma.workstation.findUnique({ where: { id: ws[1] } })).resolves.not.toBeNull();
    });

    it('404s when the workstation is not allocated to this line', async () => {
      const outsider = await prisma.workstation.create({
        data: { shortName: 'XX-01', name: 'Outsider', pcName: 'PC-XX-01' },
      });

      await request(server)
        .delete(`/assembly-lines/${lineId}/workstations/${outsider.id}`)
        .set('Authorization', auth)
        .expect(404);
    });
  });

  describe('workstation deletion safety', () => {
    it('refuses to delete a workstation that is still allocated', async () => {
      await allocate(ws[0]).expect(201);

      const response = await request(server)
        .delete(`/workstations/${ws[0]}`)
        .set('Authorization', auth)
        .expect(409);

      expect(response.body.message).toContain('still allocated');
    });

    it('allows deletion once the allocation is removed', async () => {
      await allocate(ws[0]).expect(201);
      await request(server)
        .delete(`/assembly-lines/${lineId}/workstations/${ws[0]}`)
        .set('Authorization', auth)
        .expect(200);

      await request(server).delete(`/workstations/${ws[0]}`).set('Authorization', auth).expect(204);
    });
  });
});

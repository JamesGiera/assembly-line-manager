import 'dotenv/config';
import { hash } from '@node-rs/argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set — copy .env.example to .env first.');
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const DEMO_USER = { email: 'admin@example.com', password: 'Admin123!' };

const PRODUCTS = ['8DAB', '8DJH', 'Simosec', 'NXPlus C'];

const WORKSTATIONS = [
  { shortName: 'LW-01', name: 'Laser welding', pcName: 'PC-LW-01' },
  { shortName: 'MW-01', name: 'Manual welding', pcName: 'PC-MW-01' },
  { shortName: 'DA-01', name: 'Drive assembly', pcName: 'PC-DA-01' },
  { shortName: 'VD-01', name: 'Voltage drop test', pcName: 'PC-VD-01' },
  { shortName: 'LT-01', name: 'Leakage test', pcName: 'PC-LT-01' },
  { shortName: 'HV-01', name: 'HV/PD test', pcName: 'PC-HV-01' },
  { shortName: 'FI-01', name: 'Final inspection', pcName: 'PC-FI-01' },
  { shortName: 'FA-01', name: 'Frame assembly', pcName: 'PC-FA-01' },
  { shortName: 'TS-01', name: 'Testing', pcName: 'PC-TS-01' },
  { shortName: 'DP-01', name: 'Dispatch', pcName: 'PC-DP-01' },
];

/**
 * Four lines, each on a different product, each with an ordered sequence of
 * workstations. Several workstations are reused across lines on purpose — that
 * is exactly what the many-to-many join table is for.
 */
const ASSEMBLY_LINES: {
  name: string;
  product: string;
  active: boolean;
  workstations: string[];
}[] = [
  {
    name: 'Convey line',
    product: '8DAB',
    active: true,
    workstations: ['Frame assembly', 'Laser welding', 'Drive assembly', 'Final inspection'],
  },
  {
    name: 'Manual line',
    product: '8DJH',
    active: true,
    workstations: ['Manual welding', 'Drive assembly', 'Leakage test', 'Final inspection'],
  },
  {
    name: 'Final assembly line',
    product: 'Simosec',
    active: true,
    workstations: ['Frame assembly', 'Drive assembly', 'Final inspection', 'Dispatch'],
  },
  {
    name: 'Testing line',
    product: 'NXPlus C',
    active: false,
    workstations: ['Voltage drop test', 'HV/PD test', 'Leakage test', 'Testing'],
  },
];

async function main(): Promise<void> {
  const passwordHash = await hash(DEMO_USER.password);
  await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: { passwordHash },
    create: { email: DEMO_USER.email, passwordHash },
  });

  for (const name of PRODUCTS) {
    await prisma.product.upsert({ where: { name }, update: {}, create: { name } });
  }

  for (const workstation of WORKSTATIONS) {
    await prisma.workstation.upsert({
      where: { shortName: workstation.shortName },
      update: { name: workstation.name, pcName: workstation.pcName },
      create: workstation,
    });
  }

  const productsByName = new Map(
    (await prisma.product.findMany()).map((product) => [product.name, product.id]),
  );
  const workstationsByName = new Map(
    (await prisma.workstation.findMany()).map((workstation) => [workstation.name, workstation.id]),
  );

  for (const definition of ASSEMBLY_LINES) {
    const productId = productsByName.get(definition.product);
    if (productId === undefined) {
      throw new Error(`Seed inconsistency: unknown product "${definition.product}"`);
    }

    const line = await prisma.assemblyLine.upsert({
      where: { productId_name: { productId, name: definition.name } },
      update: { active: definition.active },
      create: { name: definition.name, productId, active: definition.active },
    });

    // Rewrite the allocations so re-running the seed always yields the same order.
    await prisma.assemblyLineWorkstation.deleteMany({ where: { assemblyLineId: line.id } });
    await prisma.assemblyLineWorkstation.createMany({
      data: definition.workstations.map((workstationName, index) => {
        const workstationId = workstationsByName.get(workstationName);
        if (workstationId === undefined) {
          throw new Error(`Seed inconsistency: unknown workstation "${workstationName}"`);
        }
        return { assemblyLineId: line.id, workstationId, position: index + 1 };
      }),
    });
  }

  const counts = {
    users: await prisma.user.count(),
    products: await prisma.product.count(),
    assemblyLines: await prisma.assemblyLine.count(),
    workstations: await prisma.workstation.count(),
    allocations: await prisma.assemblyLineWorkstation.count(),
  };

  // eslint-disable-next-line no-console -- the seed script is a CLI tool, its output is the point
  console.log(
    'Seed completed:',
    counts,
    `\nDemo login: ${DEMO_USER.email} / ${DEMO_USER.password}`,
  );
}

main()
  .catch((error: unknown) => {
    // eslint-disable-next-line no-console -- surfacing the failure is the point
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });

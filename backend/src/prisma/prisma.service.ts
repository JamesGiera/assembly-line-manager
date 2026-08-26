import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

/**
 * Thin wrapper around the generated Prisma Client.
 *
 * Prisma 7 connects through a driver adapter, so the connection string comes
 * from the validated configuration rather than from schema.prisma.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService) {
    super({
      adapter: new PrismaPg({ connectionString: config.getOrThrow<string>('DATABASE_URL') }),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Connected to PostgreSQL');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  /**
   * Wipes every business table. Used by the integration tests to start each
   * suite from a known state; the order respects the foreign keys.
   */
  async truncateAll(): Promise<void> {
    await this.$transaction([
      this.assemblyLineWorkstation.deleteMany(),
      this.assemblyLine.deleteMany(),
      this.workstation.deleteMany(),
      this.product.deleteMany(),
    ]);
  }
}

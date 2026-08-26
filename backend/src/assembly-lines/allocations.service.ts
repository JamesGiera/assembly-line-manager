import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AllocatedWorkstationDto } from './dto/allocation.dto';

/** Prisma transaction client — the subset of the API available inside `$transaction`. */
type TransactionClient = Prisma.TransactionClient;

@Injectable()
export class AllocationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(assemblyLineId: number): Promise<AllocatedWorkstationDto[]> {
    await this.assertLineExists(this.prisma, assemblyLineId);
    return this.list(this.prisma, assemblyLineId);
  }

  /**
   * Appends an existing workstation at the end of the line.
   *
   * Runs in a transaction so that the "highest position so far" read and the
   * insert that depends on it cannot be interleaved with another allocation.
   */
  async allocate(
    assemblyLineId: number,
    workstationId: number,
  ): Promise<AllocatedWorkstationDto[]> {
    return this.prisma.$transaction(async (tx) => {
      await this.assertLineExists(tx, assemblyLineId);

      const workstation = await tx.workstation.findUnique({
        where: { id: workstationId },
        select: { id: true, name: true },
      });
      if (!workstation) {
        throw new BadRequestException(`Workstation with id ${workstationId} does not exist`);
      }

      const existing = await tx.assemblyLineWorkstation.findUnique({
        where: { assemblyLineId_workstationId: { assemblyLineId, workstationId } },
        select: { position: true },
      });
      if (existing) {
        throw new ConflictException(
          `Workstation "${workstation.name}" is already allocated to this assembly line ` +
            `at position ${existing.position}`,
        );
      }

      const highest = await tx.assemblyLineWorkstation.aggregate({
        where: { assemblyLineId },
        _max: { position: true },
      });

      await tx.assemblyLineWorkstation.create({
        data: { assemblyLineId, workstationId, position: (highest._max.position ?? 0) + 1 },
      });

      return this.list(tx, assemblyLineId);
    });
  }

  /** Removes one allocation and closes the gap it leaves in the ordering. */
  async deallocate(
    assemblyLineId: number,
    workstationId: number,
  ): Promise<AllocatedWorkstationDto[]> {
    return this.prisma.$transaction(async (tx) => {
      await this.assertLineExists(tx, assemblyLineId);

      const allocation = await tx.assemblyLineWorkstation.findUnique({
        where: { assemblyLineId_workstationId: { assemblyLineId, workstationId } },
        select: { workstationId: true },
      });
      if (!allocation) {
        throw new NotFoundException(
          `Workstation with id ${workstationId} is not allocated to assembly line ${assemblyLineId}`,
        );
      }

      await tx.assemblyLineWorkstation.delete({
        where: { assemblyLineId_workstationId: { assemblyLineId, workstationId } },
      });

      const remaining = await tx.assemblyLineWorkstation.findMany({
        where: { assemblyLineId },
        orderBy: { position: 'asc' },
        select: { workstationId: true },
      });

      await this.renumber(
        tx,
        assemblyLineId,
        remaining.map((row) => row.workstationId),
      );

      return this.list(tx, assemblyLineId);
    });
  }

  /**
   * Replaces the ordering of a line with the supplied one.
   *
   * The payload must be exactly the set of workstations currently allocated to
   * the line — no additions, no removals — so a stale client cannot silently
   * drop a station by sending an outdated list.
   */
  async reorder(
    assemblyLineId: number,
    workstationIds: number[],
  ): Promise<AllocatedWorkstationDto[]> {
    return this.prisma.$transaction(async (tx) => {
      await this.assertLineExists(tx, assemblyLineId);

      const current = await tx.assemblyLineWorkstation.findMany({
        where: { assemblyLineId },
        select: { workstationId: true },
      });
      const currentIds = new Set(current.map((row) => row.workstationId));

      const unknown = workstationIds.filter((id) => !currentIds.has(id));
      if (unknown.length > 0) {
        throw new BadRequestException(
          `Workstation(s) ${unknown.join(', ')} are not allocated to assembly line ${assemblyLineId}`,
        );
      }

      const missing = [...currentIds].filter((id) => !workstationIds.includes(id));
      if (missing.length > 0) {
        throw new BadRequestException(
          'workstationIds must contain every workstation currently allocated to the line. ' +
            `Missing: ${missing.join(', ')}`,
        );
      }

      await this.renumber(tx, assemblyLineId, workstationIds);

      return this.list(tx, assemblyLineId);
    });
  }

  /**
   * Writes positions 1..n in two passes.
   *
   * `(assemblyLineId, position)` is unique, so assigning the final numbers
   * directly would transiently collide whenever two rows swap places. The first
   * pass parks every row on a negative position — a range the real data never
   * uses — which frees all target numbers before the second pass claims them.
   */
  private async renumber(
    tx: TransactionClient,
    assemblyLineId: number,
    orderedWorkstationIds: number[],
  ): Promise<void> {
    for (const [index, workstationId] of orderedWorkstationIds.entries()) {
      await tx.assemblyLineWorkstation.update({
        where: { assemblyLineId_workstationId: { assemblyLineId, workstationId } },
        data: { position: -(index + 1) },
      });
    }

    for (const [index, workstationId] of orderedWorkstationIds.entries()) {
      await tx.assemblyLineWorkstation.update({
        where: { assemblyLineId_workstationId: { assemblyLineId, workstationId } },
        data: { position: index + 1 },
      });
    }
  }

  private async list(
    tx: TransactionClient,
    assemblyLineId: number,
  ): Promise<AllocatedWorkstationDto[]> {
    const allocations = await tx.assemblyLineWorkstation.findMany({
      where: { assemblyLineId },
      orderBy: { position: 'asc' },
      include: { workstation: { select: { shortName: true, name: true, pcName: true } } },
    });

    return allocations.map((allocation) => ({
      workstationId: allocation.workstationId,
      position: allocation.position,
      shortName: allocation.workstation.shortName,
      name: allocation.workstation.name,
      pcName: allocation.workstation.pcName,
    }));
  }

  private async assertLineExists(tx: TransactionClient, assemblyLineId: number): Promise<void> {
    const line = await tx.assemblyLine.findUnique({
      where: { id: assemblyLineId },
      select: { id: true },
    });

    if (!line) {
      throw new NotFoundException(`Assembly line with id ${assemblyLineId} was not found`);
    }
  }
}

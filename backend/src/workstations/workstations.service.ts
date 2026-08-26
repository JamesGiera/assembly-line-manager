import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWorkstationDto } from './dto/create-workstation.dto';
import { UpdateWorkstationDto } from './dto/update-workstation.dto';
import { WorkstationResponseDto } from './dto/workstation.response.dto';

type WorkstationWithCount = Prisma.WorkstationGetPayload<{
  include: { _count: { select: { allocations: true } } };
}>;

const withAllocationCount = {
  _count: { select: { allocations: true } },
} satisfies Prisma.WorkstationInclude;

@Injectable()
export class WorkstationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<WorkstationResponseDto[]> {
    const workstations = await this.prisma.workstation.findMany({
      include: withAllocationCount,
      orderBy: { name: 'asc' },
    });

    return workstations.map((workstation) => this.toResponse(workstation));
  }

  async findOne(id: number): Promise<WorkstationResponseDto> {
    const workstation = await this.prisma.workstation.findUnique({
      where: { id },
      include: withAllocationCount,
    });

    if (!workstation) {
      throw new NotFoundException(`Workstation with id ${id} was not found`);
    }

    return this.toResponse(workstation);
  }

  async create(dto: CreateWorkstationDto): Promise<WorkstationResponseDto> {
    await this.assertShortNameIsFree(dto.shortName);

    const workstation = await this.prisma.workstation.create({
      data: { shortName: dto.shortName, name: dto.name, pcName: dto.pcName },
      include: withAllocationCount,
    });

    return this.toResponse(workstation);
  }

  async update(id: number, dto: UpdateWorkstationDto): Promise<WorkstationResponseDto> {
    await this.assertExists(id);

    if (dto.shortName !== undefined) {
      await this.assertShortNameIsFree(dto.shortName, id);
    }

    const workstation = await this.prisma.workstation.update({
      where: { id },
      data: { shortName: dto.shortName, name: dto.name, pcName: dto.pcName },
      include: withAllocationCount,
    });

    return this.toResponse(workstation);
  }

  /**
   * Allocated workstations cannot be deleted. Removing one would silently drop a
   * step out of every line that uses it, so the caller has to deallocate first.
   */
  async remove(id: number): Promise<void> {
    const workstation = await this.prisma.workstation.findUnique({
      where: { id },
      include: {
        _count: { select: { allocations: true } },
        allocations: { select: { assemblyLine: { select: { name: true } } }, take: 5 },
      },
    });

    if (!workstation) {
      throw new NotFoundException(`Workstation with id ${id} was not found`);
    }

    if (workstation._count.allocations > 0) {
      const lines = workstation.allocations.map((a) => a.assemblyLine.name).join(', ');
      throw new ConflictException(
        `Workstation "${workstation.name}" is still allocated to ${workstation._count.allocations} ` +
          `assembly line(s) (${lines}). Remove those allocations first.`,
      );
    }

    await this.prisma.workstation.delete({ where: { id } });
  }

  private async assertExists(id: number): Promise<void> {
    const exists = await this.prisma.workstation.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!exists) {
      throw new NotFoundException(`Workstation with id ${id} was not found`);
    }
  }

  private async assertShortNameIsFree(shortName: string, exceptId?: number): Promise<void> {
    const duplicate = await this.prisma.workstation.findUnique({
      where: { shortName },
      select: { id: true },
    });

    if (duplicate && duplicate.id !== exceptId) {
      throw new ConflictException(`A workstation with short name "${shortName}" already exists`);
    }
  }

  private toResponse(workstation: WorkstationWithCount): WorkstationResponseDto {
    return {
      id: workstation.id,
      shortName: workstation.shortName,
      name: workstation.name,
      pcName: workstation.pcName,
      allocationCount: workstation._count.allocations,
      createdAt: workstation.createdAt,
      updatedAt: workstation.updatedAt,
    };
  }
}

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AssemblyLineResponseDto } from './dto/assembly-line.response.dto';
import { CreateAssemblyLineDto } from './dto/create-assembly-line.dto';
import { QueryAssemblyLinesDto } from './dto/query-assembly-lines.dto';
import { UpdateAssemblyLineDto } from './dto/update-assembly-line.dto';

type AssemblyLineWithRelations = Prisma.AssemblyLineGetPayload<{
  include: {
    product: { select: { id: true; name: true } };
    _count: { select: { allocations: true } };
  };
}>;

const withRelations = {
  product: { select: { id: true, name: true } },
  _count: { select: { allocations: true } },
} satisfies Prisma.AssemblyLineInclude;

@Injectable()
export class AssemblyLinesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Both filters are optional and combine into a single AND-ed WHERE clause. */
  async findAll(query: QueryAssemblyLinesDto): Promise<AssemblyLineResponseDto[]> {
    const where: Prisma.AssemblyLineWhereInput = {};

    if (query.productId !== undefined) {
      where.productId = query.productId;
    }
    if (query.active !== undefined) {
      where.active = query.active;
    }

    const lines = await this.prisma.assemblyLine.findMany({
      where,
      include: withRelations,
      orderBy: [{ product: { name: 'asc' } }, { name: 'asc' }],
    });

    return lines.map((line) => this.toResponse(line));
  }

  async findOne(id: number): Promise<AssemblyLineResponseDto> {
    const line = await this.prisma.assemblyLine.findUnique({
      where: { id },
      include: withRelations,
    });

    if (!line) {
      throw new NotFoundException(`Assembly line with id ${id} was not found`);
    }

    return this.toResponse(line);
  }

  async create(dto: CreateAssemblyLineDto): Promise<AssemblyLineResponseDto> {
    await this.assertProductExists(dto.productId);
    await this.assertNameIsFreeWithinProduct(dto.name, dto.productId);

    const line = await this.prisma.assemblyLine.create({
      data: { name: dto.name, productId: dto.productId, active: dto.active ?? true },
      include: withRelations,
    });

    return this.toResponse(line);
  }

  async update(id: number, dto: UpdateAssemblyLineDto): Promise<AssemblyLineResponseDto> {
    const current = await this.prisma.assemblyLine.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException(`Assembly line with id ${id} was not found`);
    }

    if (dto.productId !== undefined) {
      await this.assertProductExists(dto.productId);
    }

    const nextName = dto.name ?? current.name;
    const nextProductId = dto.productId ?? current.productId;
    if (nextName !== current.name || nextProductId !== current.productId) {
      await this.assertNameIsFreeWithinProduct(nextName, nextProductId, id);
    }

    const line = await this.prisma.assemblyLine.update({
      where: { id },
      data: { name: dto.name, productId: dto.productId, active: dto.active },
      include: withRelations,
    });

    return this.toResponse(line);
  }

  /**
   * Deleting a line also deletes its allocation rows (cascade in the schema).
   * The workstations themselves are shared resources and are left untouched.
   */
  async remove(id: number): Promise<void> {
    const line = await this.prisma.assemblyLine.findUnique({ where: { id }, select: { id: true } });
    if (!line) {
      throw new NotFoundException(`Assembly line with id ${id} was not found`);
    }

    await this.prisma.assemblyLine.delete({ where: { id } });
  }

  private async assertProductExists(productId: number): Promise<void> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      throw new BadRequestException(`Product with id ${productId} does not exist`);
    }
  }

  private async assertNameIsFreeWithinProduct(
    name: string,
    productId: number,
    exceptId?: number,
  ): Promise<void> {
    const duplicate = await this.prisma.assemblyLine.findUnique({
      where: { productId_name: { productId, name } },
      select: { id: true },
    });

    if (duplicate && duplicate.id !== exceptId) {
      throw new ConflictException(
        `An assembly line named "${name}" already exists for this product`,
      );
    }
  }

  private toResponse(line: AssemblyLineWithRelations): AssemblyLineResponseDto {
    return {
      id: line.id,
      name: line.name,
      active: line.active,
      productId: line.productId,
      product: line.product,
      workstationCount: line._count.allocations,
      createdAt: line.createdAt,
      updatedAt: line.updatedAt,
    };
  }
}

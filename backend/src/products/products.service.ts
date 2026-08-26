import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductResponseDto } from './dto/product.response.dto';
import { UpdateProductDto } from './dto/update-product.dto';

type ProductWithCount = Prisma.ProductGetPayload<{
  include: { _count: { select: { assemblyLines: true } } };
}>;

const withAssemblyLineCount = {
  _count: { select: { assemblyLines: true } },
} satisfies Prisma.ProductInclude;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<ProductResponseDto[]> {
    const products = await this.prisma.product.findMany({
      include: withAssemblyLineCount,
      orderBy: { name: 'asc' },
    });

    return products.map((product) => this.toResponse(product));
  }

  async findOne(id: number): Promise<ProductResponseDto> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: withAssemblyLineCount,
    });

    if (!product) {
      throw new NotFoundException(`Product with id ${id} was not found`);
    }

    return this.toResponse(product);
  }

  async create(dto: CreateProductDto): Promise<ProductResponseDto> {
    await this.assertNameIsFree(dto.name);

    const product = await this.prisma.product.create({
      data: { name: dto.name },
      include: withAssemblyLineCount,
    });

    return this.toResponse(product);
  }

  async update(id: number, dto: UpdateProductDto): Promise<ProductResponseDto> {
    await this.assertExists(id);

    if (dto.name !== undefined) {
      await this.assertNameIsFree(dto.name, id);
    }

    const product = await this.prisma.product.update({
      where: { id },
      data: { name: dto.name },
      include: withAssemblyLineCount,
    });

    return this.toResponse(product);
  }

  /**
   * A product is only removable once it has no assembly lines: deleting it
   * otherwise would either orphan or silently destroy production lines.
   */
  async remove(id: number): Promise<void> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: withAssemblyLineCount,
    });

    if (!product) {
      throw new NotFoundException(`Product with id ${id} was not found`);
    }

    if (product._count.assemblyLines > 0) {
      throw new ConflictException(
        `Product "${product.name}" still has ${product._count.assemblyLines} assembly line(s). ` +
          'Delete or reassign them first.',
      );
    }

    await this.prisma.product.delete({ where: { id } });
  }

  private async assertExists(id: number): Promise<void> {
    const exists = await this.prisma.product.findUnique({ where: { id }, select: { id: true } });
    if (!exists) {
      throw new NotFoundException(`Product with id ${id} was not found`);
    }
  }

  private async assertNameIsFree(name: string, exceptId?: number): Promise<void> {
    const duplicate = await this.prisma.product.findUnique({
      where: { name },
      select: { id: true },
    });

    if (duplicate && duplicate.id !== exceptId) {
      throw new ConflictException(`A product named "${name}" already exists`);
    }
  }

  private toResponse(product: ProductWithCount): ProductResponseDto {
    return {
      id: product.id,
      name: product.name,
      assemblyLineCount: product._count.assemblyLines,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }
}

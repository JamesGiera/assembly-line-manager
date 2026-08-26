import { ApiProperty } from '@nestjs/swagger';

export class ProductResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: '8DAB' })
  name!: string;

  @ApiProperty({ example: 2, description: 'Number of assembly lines built for this product' })
  assemblyLineCount!: number;

  @ApiProperty({ example: '2026-08-26T09:15:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-08-26T09:15:00.000Z' })
  updatedAt!: Date;
}

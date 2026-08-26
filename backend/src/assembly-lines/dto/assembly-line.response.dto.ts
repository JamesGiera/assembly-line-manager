import { ApiProperty } from '@nestjs/swagger';

export class AssemblyLineProductDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: '8DAB' })
  name!: string;
}

export class AssemblyLineResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Convey line' })
  name!: string;

  @ApiProperty({ example: true })
  active!: boolean;

  @ApiProperty({ example: 1 })
  productId!: number;

  @ApiProperty({ type: AssemblyLineProductDto })
  product!: AssemblyLineProductDto;

  @ApiProperty({ example: 5, description: 'Number of workstations allocated to this line' })
  workstationCount!: number;

  @ApiProperty({ example: '2026-08-26T09:15:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-08-26T09:15:00.000Z' })
  updatedAt!: Date;
}

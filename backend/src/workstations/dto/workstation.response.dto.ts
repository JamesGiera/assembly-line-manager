import { ApiProperty } from '@nestjs/swagger';

export class WorkstationResponseDto {
  @ApiProperty({ example: 5 })
  id!: number;

  @ApiProperty({ example: 'LW-01' })
  shortName!: string;

  @ApiProperty({ example: 'Laser welding' })
  name!: string;

  @ApiProperty({ example: 'PC-LW-01' })
  pcName!: string;

  @ApiProperty({ example: 3, description: 'Number of assembly lines this workstation is used on' })
  allocationCount!: number;

  @ApiProperty({ example: '2026-08-26T09:15:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-08-26T09:15:00.000Z' })
  updatedAt!: Date;
}

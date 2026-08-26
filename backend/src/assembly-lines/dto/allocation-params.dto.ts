import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

/** Route parameters of `/assembly-lines/:id/workstations/:workstationId`. */
export class AllocationParamsDto {
  @ApiProperty({ example: 1, description: 'Assembly line id' })
  @Type(() => Number)
  @IsInt({ message: 'id must be an integer' })
  @Min(1, { message: 'id must be a positive integer' })
  id!: number;

  @ApiProperty({ example: 5, description: 'Allocated workstation id' })
  @Type(() => Number)
  @IsInt({ message: 'workstationId must be an integer' })
  @Min(1, { message: 'workstationId must be a positive integer' })
  workstationId!: number;
}

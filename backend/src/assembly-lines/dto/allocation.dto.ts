import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, ArrayUnique, IsArray, IsInt, Min } from 'class-validator';

export class AllocateWorkstationDto {
  @ApiProperty({ example: 5, description: 'Id of an existing workstation to append to the line' })
  @Type(() => Number)
  @IsInt({ message: 'workstationId must be an integer' })
  @Min(1, { message: 'workstationId must be a positive integer' })
  workstationId!: number;
}

export class ReorderWorkstationsDto {
  @ApiProperty({
    example: [5, 2, 8, 1],
    description:
      'The complete list of workstation ids currently allocated to the line, in the desired order',
    type: [Number],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'workstationIds must contain at least one id' })
  @ArrayUnique({ message: 'workstationIds must not contain duplicates' })
  @Type(() => Number)
  @IsInt({ each: true, message: 'each value in workstationIds must be an integer' })
  @Min(1, { each: true, message: 'each value in workstationIds must be a positive integer' })
  workstationIds!: number[];
}

export class AllocatedWorkstationDto {
  @ApiProperty({ example: 5 })
  workstationId!: number;

  @ApiProperty({ example: 1, description: '1-based position of the station inside the line' })
  position!: number;

  @ApiProperty({ example: 'LW-01' })
  shortName!: string;

  @ApiProperty({ example: 'Laser welding' })
  name!: string;

  @ApiProperty({ example: 'PC-LW-01' })
  pcName!: string;
}

import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

/** Shared validation for numeric `:id` route parameters. */
export class IdParamDto {
  @ApiProperty({ example: 1, description: 'Numeric resource identifier' })
  @Type(() => Number)
  @IsInt({ message: 'id must be an integer' })
  @Min(1, { message: 'id must be a positive integer' })
  id!: number;
}

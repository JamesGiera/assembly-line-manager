import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { trim } from '../../common/transforms';

export class CreateAssemblyLineDto {
  @ApiProperty({ example: 'Convey line', description: 'Name of the assembly line' })
  @IsString()
  @Transform(trim)
  @IsNotEmpty({ message: 'name is required' })
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 1, description: 'Id of the product this line assembles' })
  @Type(() => Number)
  @IsInt({ message: 'productId must be an integer' })
  @Min(1, { message: 'productId must be a positive integer' })
  productId!: number;

  @ApiPropertyOptional({ example: true, default: true, description: 'Whether the line is in use' })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

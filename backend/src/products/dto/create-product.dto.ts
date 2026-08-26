import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trim } from '../../common/transforms';

export class CreateProductDto {
  @ApiProperty({ example: '8DAB', description: 'Unique product name', maxLength: 120 })
  @IsString()
  @Transform(trim)
  @IsNotEmpty({ message: 'name is required' })
  @MaxLength(120)
  name!: string;
}

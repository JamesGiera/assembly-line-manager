import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trim } from '../../common/transforms';

export class CreateWorkstationDto {
  @ApiProperty({ example: 'LW-01', description: 'Short unique code used on the shop floor' })
  @IsString()
  @Transform(trim)
  @IsNotEmpty({ message: 'shortName is required' })
  @MaxLength(32)
  shortName!: string;

  @ApiProperty({ example: 'Laser welding', description: 'Full descriptive name' })
  @IsString()
  @Transform(trim)
  @IsNotEmpty({ message: 'name is required' })
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 'PC-LW-01', description: 'Host name of the station computer' })
  @IsString()
  @Transform(trim)
  @IsNotEmpty({ message: 'pcName is required' })
  @MaxLength(64)
  pcName!: string;
}

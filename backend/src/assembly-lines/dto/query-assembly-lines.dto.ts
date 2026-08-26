import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';
import { toBoolean } from '../../common/transforms';

/** Query filters for `GET /assembly-lines`. Both filters may be combined. */
export class QueryAssemblyLinesDto {
  @ApiPropertyOptional({ example: 1, description: 'Return only lines of this product' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'productId must be an integer' })
  @Min(1, { message: 'productId must be a positive integer' })
  productId?: number;

  @ApiPropertyOptional({
    example: true,
    description: 'Return only active (`true`) or only inactive (`false`) lines',
  })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean({ message: 'active must be either true or false' })
  active?: boolean;
}

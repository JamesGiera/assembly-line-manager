import { ApiProperty } from '@nestjs/swagger';

/** Shape of every error returned by the API — documented once, reused in Swagger. */
export class ErrorResponseDto {
  @ApiProperty({ example: 404 })
  statusCode!: number;

  @ApiProperty({
    example: 'Product with id 42 was not found',
    description: 'Human readable message, or a list of validation messages',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
  })
  message!: string | string[];

  @ApiProperty({ example: 'Not Found' })
  error!: string;
}

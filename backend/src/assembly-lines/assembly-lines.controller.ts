import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { IdParamDto } from '../common/dto/id-param.dto';
import { AssemblyLinesService } from './assembly-lines.service';
import { AssemblyLineResponseDto } from './dto/assembly-line.response.dto';
import { CreateAssemblyLineDto } from './dto/create-assembly-line.dto';
import { QueryAssemblyLinesDto } from './dto/query-assembly-lines.dto';
import { UpdateAssemblyLineDto } from './dto/update-assembly-line.dto';

@ApiTags('Assembly lines')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'Missing or invalid token' })
@Controller('assembly-lines')
export class AssemblyLinesController {
  constructor(private readonly assemblyLinesService: AssemblyLinesService) {}

  @Get()
  @ApiOperation({
    summary: 'List assembly lines',
    description:
      'Supports `?productId=<id>` and `?active=true|false`. The two filters can be combined, ' +
      'e.g. `/assembly-lines?productId=1&active=true`.',
  })
  @ApiOkResponse({ type: [AssemblyLineResponseDto] })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Invalid filter value' })
  findAll(@Query() query: QueryAssemblyLinesDto): Promise<AssemblyLineResponseDto[]> {
    return this.assemblyLinesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single assembly line' })
  @ApiOkResponse({ type: AssemblyLineResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  findOne(@Param() params: IdParamDto): Promise<AssemblyLineResponseDto> {
    return this.assemblyLinesService.findOne(params.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create an assembly line for an existing product' })
  @ApiCreatedResponse({ type: AssemblyLineResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Validation failed or unknown product',
  })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'Name already used by this product' })
  create(@Body() dto: CreateAssemblyLineDto): Promise<AssemblyLineResponseDto> {
    return this.assemblyLinesService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an assembly line' })
  @ApiOkResponse({ type: AssemblyLineResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'Validation failed or unknown product',
  })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'Name already used by this product' })
  update(
    @Param() params: IdParamDto,
    @Body() dto: UpdateAssemblyLineDto,
  ): Promise<AssemblyLineResponseDto> {
    return this.assemblyLinesService.update(params.id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete an assembly line',
    description: 'Its allocations are removed as well; the workstations themselves are kept.',
  })
  @ApiNoContentResponse({ description: 'Assembly line deleted' })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  remove(@Param() params: IdParamDto): Promise<void> {
    return this.assemblyLinesService.remove(params.id);
  }
}

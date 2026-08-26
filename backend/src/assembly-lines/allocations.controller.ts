import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { IdParamDto } from '../common/dto/id-param.dto';
import { AllocationsService } from './allocations.service';
import { AllocationParamsDto } from './dto/allocation-params.dto';
import {
  AllocateWorkstationDto,
  AllocatedWorkstationDto,
  ReorderWorkstationsDto,
} from './dto/allocation.dto';

@ApiTags('Allocations')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'Missing or invalid token' })
@Controller('assembly-lines/:id/workstations')
export class AllocationsController {
  constructor(private readonly allocationsService: AllocationsService) {}

  @Get()
  @ApiOperation({ summary: 'List the workstations of a line, ordered by position' })
  @ApiOkResponse({ type: [AllocatedWorkstationDto] })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Assembly line not found' })
  findAll(@Param() params: IdParamDto): Promise<AllocatedWorkstationDto[]> {
    return this.allocationsService.findAll(params.id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Allocate an existing workstation to the line',
    description:
      'The workstation is appended at the end; the position is assigned by the backend. ' +
      'Returns the full, ordered allocation list.',
  })
  @ApiCreatedResponse({ type: [AllocatedWorkstationDto] })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Workstation does not exist' })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Assembly line not found' })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Workstation is already allocated to this line',
  })
  allocate(
    @Param() params: IdParamDto,
    @Body() dto: AllocateWorkstationDto,
  ): Promise<AllocatedWorkstationDto[]> {
    return this.allocationsService.allocate(params.id, dto.workstationId);
  }

  @Put('reorder')
  @ApiOperation({
    summary: 'Replace the ordering of the allocated workstations',
    description:
      'The body must list every workstation currently allocated to the line, in the desired ' +
      'order. Positions 1..n are rewritten inside a single transaction.',
  })
  @ApiOkResponse({ type: [AllocatedWorkstationDto] })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'The list contains unknown workstations or is missing allocated ones',
  })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Assembly line not found' })
  reorder(
    @Param() params: IdParamDto,
    @Body() dto: ReorderWorkstationsDto,
  ): Promise<AllocatedWorkstationDto[]> {
    return this.allocationsService.reorder(params.id, dto.workstationIds);
  }

  @Delete(':workstationId')
  @ApiOperation({
    summary: 'Remove one workstation from the line',
    description: 'The remaining workstations are renumbered so positions stay contiguous.',
  })
  @ApiOkResponse({ type: [AllocatedWorkstationDto] })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Assembly line not found or workstation not allocated to it',
  })
  deallocate(@Param() params: AllocationParamsDto): Promise<AllocatedWorkstationDto[]> {
    return this.allocationsService.deallocate(params.id, params.workstationId);
  }
}

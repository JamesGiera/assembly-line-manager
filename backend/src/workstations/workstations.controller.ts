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
import { CreateWorkstationDto } from './dto/create-workstation.dto';
import { UpdateWorkstationDto } from './dto/update-workstation.dto';
import { WorkstationResponseDto } from './dto/workstation.response.dto';
import { WorkstationsService } from './workstations.service';

@ApiTags('Workstations')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'Missing or invalid token' })
@Controller('workstations')
export class WorkstationsController {
  constructor(private readonly workstationsService: WorkstationsService) {}

  @Get()
  @ApiOperation({ summary: 'List all workstations ordered by name' })
  @ApiOkResponse({ type: [WorkstationResponseDto] })
  findAll(): Promise<WorkstationResponseDto[]> {
    return this.workstationsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single workstation' })
  @ApiOkResponse({ type: WorkstationResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  findOne(@Param() params: IdParamDto): Promise<WorkstationResponseDto> {
    return this.workstationsService.findOne(params.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a workstation' })
  @ApiCreatedResponse({ type: WorkstationResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'Validation failed' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'Short name already taken' })
  create(@Body() dto: CreateWorkstationDto): Promise<WorkstationResponseDto> {
    return this.workstationsService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a workstation' })
  @ApiOkResponse({ type: WorkstationResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'Short name already taken' })
  update(
    @Param() params: IdParamDto,
    @Body() dto: UpdateWorkstationDto,
  ): Promise<WorkstationResponseDto> {
    return this.workstationsService.update(params.id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a workstation that is not allocated to any line' })
  @ApiNoContentResponse({ description: 'Workstation deleted' })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'Workstation is still allocated' })
  remove(@Param() params: IdParamDto): Promise<void> {
    return this.workstationsService.remove(params.id);
  }
}

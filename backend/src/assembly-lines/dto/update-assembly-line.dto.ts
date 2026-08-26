import { PartialType } from '@nestjs/swagger';
import { CreateAssemblyLineDto } from './create-assembly-line.dto';

export class UpdateAssemblyLineDto extends PartialType(CreateAssemblyLineDto) {}

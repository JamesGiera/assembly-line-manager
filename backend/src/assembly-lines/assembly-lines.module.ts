import { Module } from '@nestjs/common';
import { AllocationsController } from './allocations.controller';
import { AllocationsService } from './allocations.service';
import { AssemblyLinesController } from './assembly-lines.controller';
import { AssemblyLinesService } from './assembly-lines.service';

@Module({
  controllers: [AssemblyLinesController, AllocationsController],
  providers: [AssemblyLinesService, AllocationsService],
  exports: [AssemblyLinesService, AllocationsService],
})
export class AssemblyLinesModule {}

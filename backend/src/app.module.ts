import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AssemblyLinesModule } from './assembly-lines/assembly-lines.module';
import { AuthModule } from './auth/auth.module';
import { validateEnvironment } from './config/configuration';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { WorkstationsModule } from './workstations/workstations.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnvironment }),
    PrismaModule,
    AuthModule,
    ProductsModule,
    AssemblyLinesModule,
    WorkstationsModule,
  ],
})
export class AppModule {}

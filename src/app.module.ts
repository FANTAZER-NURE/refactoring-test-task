import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { LogsModule } from './logs/logs.module';
import {TypedConfigModule } from './config/typed-config.module';

@Module({
  imports: [PrismaModule, LogsModule, TypedConfigModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

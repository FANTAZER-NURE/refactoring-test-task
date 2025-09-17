import { Module } from '@nestjs/common';
import { FacebookService } from './facebook.service';
import { AlterService } from './alter.service';
import { ElnopyService } from './elnopy.service';
import { RobotnikService } from './robotnik.service';
import { LogsModule } from '../logs/logs.module';
import { PrismaModule } from '../prisma/prisma.module';
import { TypedConfigModule } from '../config/typed-config.module';

@Module({
  imports: [LogsModule, PrismaModule, TypedConfigModule],
  providers: [FacebookService, AlterService, ElnopyService, RobotnikService],
  exports: [FacebookService, AlterService, ElnopyService, RobotnikService],
})
export class IntegrationsModule {}

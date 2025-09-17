import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { LogsModule } from '../logs/logs.module';
import { TypedConfigModule } from '../config/typed-config.module';
import { SmsService } from './sms.service';
import { TelegramService } from './telegram.service';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [PrismaModule, LogsModule, TypedConfigModule],
  providers: [TelegramService, SmsService],
  controllers: [NotificationsController],
  exports: [TelegramService, SmsService],
})
export class NotificationsModule {}

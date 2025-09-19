import { Module } from '@nestjs/common';
import { LeadsService } from './leads.service';
import { LeadsController } from './leads.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { LogsModule } from '../logs/logs.module';
import { IntegrationsModule } from '../integrations/integrations.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { TypedConfigModule } from '../config/typed-config.module';
import { BuyerConfigService } from '../config/buyer-config.service';

@Module({
  imports: [
    PrismaModule,
    LogsModule,
    IntegrationsModule,
    NotificationsModule,
    TypedConfigModule,
  ],
  providers: [LeadsService, BuyerConfigService],
  controllers: [LeadsController],
  exports: [LeadsService],
})
export class LeadsModule {}

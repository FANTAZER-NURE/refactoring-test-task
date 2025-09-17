import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { LogsModule } from './logs/logs.module';
import { TypedConfigModule } from './config/typed-config.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { NotificationsModule } from './notifications/notifications.module';
import { LeadsModule } from './leads/leads.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    PrismaModule,
    LogsModule,
    TypedConfigModule,
    IntegrationsModule,
    NotificationsModule,
    LeadsModule,
    AdminModule,
  ],
})
export class AppModule {}

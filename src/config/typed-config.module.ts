import { Module } from '@nestjs/common';
import { TypedConfigService } from './typed-config.service';
import { ConfigModule } from '@nestjs/config';
import configuration from './configuration';
import { envSchema } from './validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [configuration],
      validate: (config: Record<string, unknown>) => {
        const result = envSchema.safeParse(config);
        if (!result.success) {
          const formatted = result.error.format();
          throw new Error(
            `Invalid environment configuration: ${JSON.stringify(formatted)}`
          );
        }
        return result.data;
      },
    }),
  ],
  providers: [TypedConfigService],
  exports: [TypedConfigService],
})
export class TypedConfigModule {}

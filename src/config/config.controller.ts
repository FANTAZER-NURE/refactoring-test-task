import { Controller } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";


@Controller('api/config')
export class ConfigController {

  constructor(
      private configService: ConfigService,
    ) {}
}
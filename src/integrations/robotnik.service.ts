import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { LogsService } from '../logs/logs.service';
import { TypedConfigService } from '../config/typed-config.service';

@Injectable()
export class RobotnikService {
  constructor(
    private readonly logger: LogsService,
    private readonly configService: TypedConfigService
  ) {}

  async send(payload: any, leadId: number): Promise<string> {
    try {
      const config = {
        method: 'post' as const,
        maxBodyLength: Infinity,
        url: this.configService.get('robotnik_url'),
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
          'x-apollo-operation-name': 'CreateLeadFromApi',
          'apollo-require-preflight': 'true',
        },
        data: payload,
      };

      const response = await axios(config);

      if (response.data.errors) {
        await this.logger.error(
          `Error sending data to Robotnik: ${response.data.errors[0].message}`,
          leadId,
          'robotnik'
        );
        return response.data.errors[0].message;
      }

      await this.logger.info(
        `Data sent to Robotnik: ${JSON.stringify(response.data)}`,
        leadId,
        'robotnik'
      );

      if (response.data.data.createLeadFromApi.autologin) {
        return response.data.data.createLeadFromApi.autologin;
      } else {
        return 'https://google.com';
      }
    } catch (error: any) {
      if (!error.response) {
        await this.logger.error(
          `Error sending data to Robotnik: ${error}`,
          leadId,
          'robotnik'
        );
        return 'Something went wrong, please try again later';
      }
      await this.logger.error(
        `Error sending data to Robotnik: ${error.response.data}`,
        leadId,
        'robotnik'
      );
      return error.response.data;
    }
  }
}

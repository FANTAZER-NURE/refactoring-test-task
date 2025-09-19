import { Injectable } from '@nestjs/common';
import { LogsService } from '../logs/logs.service';
import { HttpClientService } from '../http/http-client.service';

@Injectable()
export class AlterService {
  constructor(
    private readonly logger: LogsService,
    private readonly http: HttpClientService
  ) {}

  async send(dataForAlter: any, leadId: number): Promise<string> {
    await this.logger.info(
      `Data for Alter: ${JSON.stringify(dataForAlter)}`,
      leadId,
      'alter'
    );

    try {
      const response = await this.http.instance.post(`.......`, dataForAlter, {
        timeout: 30000,
      });

      if (response.data.status === 'ok') {
        await this.logger.info(
          `Alter API Response: ${JSON.stringify(response.data)}`,
          leadId,
          'alter'
        );
        if (response.data?.url) {
          return response.data.url;
        } else {
          return 'https://google.com';
        }
      } else {
        await this.logger.error(
          `Alter API Error: ${JSON.stringify(response.data)}`,
          leadId,
          'alter'
        );
        return response.data.error;
      }
    } catch (error: any) {
      await this.logger.error(
        `Alter API Error: ${JSON.stringify(error)}`,
        leadId,
        'alter'
      );
      throw new Error(error.message);
    }
  }
}

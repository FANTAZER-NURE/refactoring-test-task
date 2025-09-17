import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { LogsService } from '../logs/logs.service';

@Injectable()
export class AlterService {
  constructor(private readonly logger: LogsService) {}

  async send(dataForAlter: any, leadId: number): Promise<string> {
    await this.logger.info(
      `Data for Alter: ${JSON.stringify(dataForAlter)}`,
      leadId,
      'alter'
    );

    try {
      const response = await axios({
        method: 'post',
        url: `.......`,
        timeout: 30000,
        data: dataForAlter,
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

import { Injectable } from '@nestjs/common';
import { LogsService } from '../logs/logs.service';
import { HttpClientService } from '../http/http-client.service';

@Injectable()
export class ElnopyService {
  constructor(
    private readonly logger: LogsService,
    private readonly http: HttpClientService
  ) {}

  async send(dataForElnopy: any, leadId: number): Promise<string> {
    try {
      const response = await this.http.instance.post(`......`, dataForElnopy, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 20000,
      });

      if (response.data && response.data.success === true) {
        await this.logger.info(
          `Elnopy API Response: ${JSON.stringify(response.data)}`,
          leadId,
          'elnopy'
        );
        if (response.data.autologin !== null) {
          return response.data.autologin;
        }
        return 'https://google.com';
      } else {
        const errorMessage = response.data?.message || 'Unknown API error';
        await this.logger.info(
          `Elnopy API Error: ${JSON.stringify({
            status: response.status,
            statusText: response.statusText,
            data: response.data,
          })}`,
          leadId,
          'elnopy'
        );

        if (
          response.data?.success === false &&
          response.data?.message === 'Phone number not valid!'
        ) {
          throw new Error(errorMessage);
        } else {
          return response.data?.autologin || 'https://google.com';
        }
      }
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || error.message || 'Unknown error';
      await this.logger.error(
        `Elnopy API Error: ${JSON.stringify({
          message: error.message,
          code: error.code,
          response: error.response
            ? {
                status: error.response.status,
                statusText: error.response.statusText,
                data: error.response.data,
              }
            : null,
        })}`,
        leadId,
        'elnopy'
      );

      throw new Error(errorMessage);
    }
  }
}

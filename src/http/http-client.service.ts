import { Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';

@Injectable()
export class HttpClientService {
  private readonly client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      timeout: 15000,
      headers: { 'Content-Type': 'application/json' },
    });

    this.client.interceptors.response.use(
      (res) => res,
      async (error) => {
        const cfg = error.config;
        if (!cfg) throw error;
        const maxRetries = 2;
        cfg.__retryCount = cfg.__retryCount || 0;
        if (
          error.response &&
          error.response.status >= 400 &&
          error.response.status < 500 &&
          error.response.status !== 429
        ) {
          throw error;
        }
        if (cfg.__retryCount < maxRetries) {
          cfg.__retryCount += 1;
          const delay = 300 * Math.pow(2, cfg.__retryCount - 1);
          await new Promise((r) => setTimeout(r, delay));
          return this.client(cfg);
        }
        throw error;
      }
    );
  }

  get instance(): AxiosInstance {
    return this.client;
  }
}

import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { LogsService } from '../logs/logs.service';
import { PrismaService } from '../prisma/prisma.service';
import { TypedConfigService } from '../config/typed-config.service';
import { Lead } from '@prisma/client';

@Injectable()
export class TelegramService {
  private readonly telegramBotToken: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: LogsService,
    private readonly configService: TypedConfigService
  ) {
    this.telegramBotToken = this.configService.get('telegram_bot_token');
  }

  async addSubscriber(chatId: string, name?: string) {
    return this.prisma.telegramSubscriber.upsert({
      where: { chatId },
      update: {
        isActive: true,
        name: name || undefined,
      },
      create: {
        chatId,
        name: name || undefined,
        isActive: true,
      },
    });
  }

  async removeSubscriber(chatId: string) {
    return this.prisma.telegramSubscriber.update({
      where: { chatId },
      data: { isActive: false },
    });
  }

  async getActiveSubscribers() {
    return this.prisma.telegramSubscriber.findMany({
      where: { isActive: true },
    });
  }

  async notifyLead(lead: Lead, dto: any): Promise<void> {
    if (!this.telegramBotToken) {
      await this.logger.info(
        `Telegram notification skipped: Missing bot token`,
        lead.id,
        'telegram'
      );
      return;
    }

    const subscribers = await this.getActiveSubscribers();
    if (subscribers.length === 0) {
      await this.logger.info(
        `Telegram notification skipped: No active subscribers`,
        lead.id,
        'telegram'
      );
      return;
    }

    const message =
      `🔔 *NEW LEAD*\n` +
      `ID: \`${lead.id}\`\n` +
      `Name: *${dto.fname} ${dto.lname}*\n` +
      `Email: ${dto.email}\n` +
      `Phone: \`${dto.fullPhone}\`\n` +
      `Country: ${dto.country}\n` +
      `Buyer: *${dto.buyer}*\n` +
      `Funnel: ${dto.funnel}\n` +
      `Source: ${dto.source || 'N/A'}\n` +
      `UTM Source: ${dto.utm_source || 'N/A'}\n` +
      `UTM Campaign: ${dto.utm_campaign || 'N/A'}\n` +
      `Created: ${new Date().toISOString()}`;

    const url = `https://api.telegram.org/bot${this.telegramBotToken}/sendMessage`;
    const successfulNotifications: string[] = [];
    const failedNotifications: string[] = [];

    for (const subscriber of subscribers) {
      try {
        await axios({
          method: 'post',
          url: url,
          data: {
            chat_id: subscriber.chatId,
            text: message,
            parse_mode: 'Markdown',
          },
          timeout: 10000,
        });
        successfulNotifications.push(subscriber.chatId);
      } catch (error: any) {
        failedNotifications.push(subscriber.chatId);
        await this.logger.error(
          `Failed to send Telegram notification to chat ID ${subscriber.chatId}: ${error.message}`,
          lead.id,
          'telegram'
        );
      }
    }

    await this.logger.info(
      `Telegram notifications summary: ${successfulNotifications.length} sent, ${failedNotifications.length} failed`,
      lead.id,
      'telegram'
    );
  }
}

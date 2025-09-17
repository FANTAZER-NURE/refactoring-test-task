import { Body, Controller, Post } from '@nestjs/common';
import { TelegramService } from './telegram.service';

@Controller()
export class NotificationsController {
  constructor(private readonly telegramService: TelegramService) {}

  @Post('telegram/webhook')
  async handleTelegramWebhook(@Body() update: any) {
    if (update.message && update.message.text) {
      const chatId = update.message.chat.id.toString();
      const text = update.message.text;

      if (text === '/subscribe') {
        const name = update.message.from.first_name;
        await this.telegramService.addSubscriber(chatId, name);
        return { success: true, message: 'Subscribed successfully' };
      }

      if (text === '/unsubscribe') {
        await this.telegramService.removeSubscriber(chatId);
        return { success: true, message: 'Unsubscribed successfully' };
      }
    }

    return { success: true };
  }
}

import { Controller, Get } from '@nestjs/common';

@Controller()
export class AdminController {
  @Get('/')
  getRoot(): string {
    return 'Hello World!';
  }
}

import { Body, Controller, Get, Post } from '@nestjs/common';
import { LeadsService } from './leads.service';
import { CreateLeadDto } from './lead.dto';

@Controller()
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post('registration')
  async register(@Body() createLeadDto: CreateLeadDto): Promise<string> {
    return this.leadsService.createLead(createLeadDto);
  }

  @Post('toggle-destination')
  async toggleDestination(
    @Body() body: { destination: 'robotnik' | 'elnopy' }
  ): Promise<{ currentDestination: string }> {
    return this.leadsService.toggleLeadDestination(body.destination);
  }

  @Get('current-destination')
  async getCurrentDestination(): Promise<{ currentDestination: string }> {
    return this.leadsService.getCurrentDestination();
  }
}

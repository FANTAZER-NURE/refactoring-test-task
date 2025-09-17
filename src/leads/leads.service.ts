import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LogsService } from '../logs/logs.service';
import { CreateLeadDto } from './lead.dto';
import { createHash } from 'node:crypto';
import { FacebookService } from '../integrations/facebook.service';
import { AlterService } from '../integrations/alter.service';
import { ElnopyService } from '../integrations/elnopy.service';
import { RobotnikService } from '../integrations/robotnik.service';
import { SmsService } from '../notifications/sms.service';
import { TelegramService } from '../notifications/telegram.service';
import { TypedConfigService } from '../config/typed-config.service';

@Injectable()
export class LeadsService {
  private isSendToRobotnik: boolean = true;

  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: LogsService,
    private readonly facebook: FacebookService,
    private readonly alter: AlterService,
    private readonly elnopy: ElnopyService,
    private readonly robotnik: RobotnikService,
    private readonly sms: SmsService,
    private readonly telegram: TelegramService,
    private readonly config: TypedConfigService
  ) {}

  async createLead(createLeadDto: CreateLeadDto): Promise<string> {
    const lead = await this.prisma.lead.create({
      data: {
        fb_token: createLeadDto.fb_token,
        pixel: createLeadDto.pixel,
        fullPhone: createLeadDto.fullPhone,
        funnel: createLeadDto.funnel,
        source: createLeadDto.source,
        fname: createLeadDto.fname,
        lname: createLeadDto.lname,
        email: createLeadDto.email,
        ip: createLeadDto.ip,
        buyer: createLeadDto.buyer,
        offerId: createLeadDto.offerId,
        flowId: createLeadDto.flowId,
        buyerId: createLeadDto.buyerId,
        domain: createLeadDto.domain,
        country: createLeadDto.country,
        iso: createLeadDto.iso,
        language: createLeadDto.language,
        utm_source: createLeadDto.utm_source,
        clickid: createLeadDto.clickid,
        utm_campaign: createLeadDto.utm_campaign,
        utm_content: createLeadDto.utm_content,
        adName: createLeadDto.adName,
        adsetName: createLeadDto.adsetName,
        FBData: {
          create: {
            em: createHash('md5')
              .update(createLeadDto.email?.toLowerCase() || '')
              .digest('hex'),
            fn: createHash('md5')
              .update(createLeadDto.fname?.toLowerCase() || '')
              .digest('hex'),
            ln: createHash('md5')
              .update(createLeadDto.lname?.toLowerCase() || '')
              .digest('hex'),
            ph: createHash('md5')
              .update(createLeadDto.fullPhone?.toLowerCase() || '')
              .digest('hex'),
            country: createHash('md5')
              .update(createLeadDto.country?.toLowerCase() || '')
              .digest('hex'),
            client_ip_address: createLeadDto.ip,
            client_user_agent: createLeadDto.userAgent,
            fbc: createLeadDto.fbc,
            fbp: createLeadDto.fbp,
            external_id: createLeadDto.externalId,
          },
        },
        ConversionEvent: {
          create: {
            currency: createLeadDto.currency,
            value: createLeadDto.value,
            content_name: createLeadDto.contentName,
            content_category: createLeadDto.contentCategory,
            content_type: createLeadDto.contentType,
          },
        },
        DeviceInfo: {
          create: {
            deviceType: createLeadDto.deviceType,
            userAgent: createLeadDto.userAgent,
            os: createLeadDto.os,
            osVersion: createLeadDto.osVersion,
            browser: createLeadDto.browser,
            browserVersion: createLeadDto.browserVersion,
            ip: createLeadDto.ip,
            language: createLeadDto.language,
          },
        },
      },
      include: {
        FBData: true,
        ConversionEvent: true,
        DeviceInfo: true,
      },
    });

    if (createLeadDto.fb_token && createLeadDto.pixel) {
      try {
        await this.facebook.sendEvent(
          'Lead',
          lead as any,
          createLeadDto.fb_token,
          createLeadDto.pixel
        );
      } catch (fbError: any) {
        await this.logger.error(
          `Error sending data to Facebook: ${fbError.message}`,
          lead.id,
          'facebook'
        );
      }
    }

    try {
      if (
        createLeadDto.fname?.toLowerCase().includes('test') ||
        createLeadDto.lname?.toLowerCase().includes('test') ||
        createLeadDto.email?.toLowerCase().includes('test') ||
        createLeadDto.funnel?.toLowerCase().includes('test')
      ) {
        await this.logger.info(
          `Telegram notification skipped: Lead is a test lead`,
          lead.id,
          'telegram'
        );
      } else {
        await this.telegram.notifyLead(lead, createLeadDto);
      }
    } catch (telegramError: any) {
      await this.logger.error(
        `Error sending Telegram notification: ${telegramError.message}`,
        lead.id,
        'telegram'
      );
    }

    // Optionally send SMS
    try {
      await this.sms.sendLeadConfirmation(lead);
    } catch {}

    // Send to external destination
    if (this.isSendToRobotnik) {
      const payload = {
        query: `mutation CreateLeadFromApi($input: CreateLeadApiInput!) {\n          createLeadFromApi(input: $input) {\n            autologin\n          }\n        }`,
        variables: {
          input: {
            email: createLeadDto.email,
            fullPhone: createLeadDto.fullPhone,
            country: createLeadDto.country,
            iso: createLeadDto.iso,
            language: createLeadDto.language,
            buyer: createLeadDto.buyer,
            source: createLeadDto.source,
            clickid: createLeadDto.clickid,
            firstName: createLeadDto.fname,
            lastName: createLeadDto.lname,
            ip: createLeadDto.ip,
            funnel: createLeadDto.funnel,
            domain: createLeadDto.domain,
            adset_name: createLeadDto.adsetName,
            ad_name: createLeadDto.adName,
            utm_source: createLeadDto.utm_source,
            utm_campaign: createLeadDto.utm_campaign,
            utm_content: createLeadDto.utm_content,
            deviceInfo: {
              language: createLeadDto.language,
              deviceType: createLeadDto.deviceType,
              userAgent: createLeadDto.userAgent,
              os: createLeadDto.os,
              osVersion: createLeadDto.osVersion,
              browser: createLeadDto.browser,
              browserVersion: createLeadDto.browserVersion,
              ip: createLeadDto.ip,
            },
          },
        },
      };
      return this.robotnik.send(payload, lead.id);
    } else {
      const buyerToken = this.generate_buyer_token(createLeadDto.buyer || '');
      const linkId = this.generate_buyer_id(
        createLeadDto.buyer || ''
      ).toString();
      try {
        return await this.elnopy.send(
          {
            link_id: linkId,
            api_token: buyerToken,
            fname: createLeadDto.fname,
            lname: createLeadDto.lname,
            email: createLeadDto.email,
            ip: createLeadDto.ip,
            fullphone: createLeadDto.fullPhone,
            country: createLeadDto.country,
            language: createLeadDto.language,
            funnel: createLeadDto.funnel,
            source: createLeadDto.funnel,
            utm_source: createLeadDto.utm_source,
            utm_campaign: createLeadDto.adsetName,
            click_id: createLeadDto.clickid,
            utm_content: createLeadDto.adName,
            c_cid: createLeadDto.externalId,
          },
          lead.id
        );
      } catch (e) {
        // fallback to alter
        return this.alter.send(
          {
            name: createLeadDto.fname,
            surname: createLeadDto.lname,
            email: createLeadDto.email,
            phone: createLeadDto.fullPhone || createLeadDto.phone,
            country_code: createLeadDto.country,
            phone_code: createLeadDto.iso,
            subid: createLeadDto.clickid,
            sub1: createLeadDto.sub1,
            sub2: createLeadDto.sub2,
            sub3: createLeadDto.sub3,
            sub4: createLeadDto.sub4,
            sub5: createLeadDto.sub5,
            utm_campaign: createLeadDto.utm_campaign,
            utm_source: createLeadDto.utm_source,
            ad_name: createLeadDto.adName,
            utm_placement: createLeadDto.utm_placement,
            campaign_id: createLeadDto.campaign_id,
            adset_id: createLeadDto.adset_id,
            pixel: createLeadDto.pixel,
            ad_id: createLeadDto.ad_id,
            adset_name: createLeadDto.adset_name,
            ip: createLeadDto.ip,
            ua: createLeadDto.userAgent,
            domain: createLeadDto.domain,
          },
          lead.id
        );
      }
    }
  }

  async toggleLeadDestination(
    destination: 'robotnik' | 'elnopy'
  ): Promise<{ currentDestination: string }> {
    this.isSendToRobotnik = destination === 'robotnik';
    await this.logger.info(
      `Lead destination switched to ${destination}`,
      0,
      'toggle'
    );
    return {
      currentDestination: this.isSendToRobotnik ? 'robotnik' : 'elnopy',
    };
  }

  async getCurrentDestination(): Promise<{ currentDestination: string }> {
    return {
      currentDestination: this.isSendToRobotnik ? 'robotnik' : 'elnopy',
    };
  }

  private generate_buyer_id(buyer: string): number {
    switch (buyer) {
      case 'vlasnyk':
        return 4;
      case 'legkokbbb':
        return 5;
      case 'taipan':
        return 6;
      case 'onion':
        return 11;
      case 'london':
        return 13;
      case 'pool':
        return 16;
      default:
        return 0;
    }
  }

  private generate_buyer_token(buyer: string): string {
    const vlasnykToken = this.config.get('vlasnyk_token');
    const legkokbbbToken = this.config.get('legkokbbb_token');
    const taipanToken = this.config.get('taipan_token');
    const onionToken = this.config.get('onion_token');
    const londonToken = this.config.get('london_token');
    const poolToken = this.config.get('pool_token');

    switch (buyer) {
      case 'vlasnyk':
        return vlasnykToken;
      case 'legkokbbb':
        return legkokbbbToken;
      case 'taipan':
        return taipanToken;
      case 'onion':
        return onionToken;
      case 'london':
        return londonToken;
      case 'pool':
        return poolToken;
      default:
        return '0blYEt43pwdAa2VKdgrjcVb3Z2Jj0bn0iWhNem1ZOLF9mjGbCvn3WL6Mker4';
    }
  }
}

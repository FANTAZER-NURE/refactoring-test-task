import { Injectable } from '@nestjs/common';
import { TypedConfigService } from './typed-config.service';

export type BuyerKey =
  | 'vlasnyk'
  | 'legkokbbb'
  | 'taipan'
  | 'onion'
  | 'london'
  | 'pool';

@Injectable()
export class BuyerConfigService {
  constructor(private readonly config: TypedConfigService) {}

  getBuyerNumericId(buyer: string): number {
    switch ((buyer || '').toLowerCase()) {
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

  getBuyerToken(buyer: string): string {
    const key = (buyer || '').toLowerCase() as BuyerKey;
    switch (key) {
      case 'vlasnyk':
        return this.config.get('vlasnyk_token');
      case 'legkokbbb':
        return this.config.get('legkokbbb_token');
      case 'taipan':
        return this.config.get('taipan_token');
      case 'onion':
        return this.config.get('onion_token');
      case 'london':
        return this.config.get('london_token');
      case 'pool':
        return this.config.get('pool_token');
      default:
        return '0blYEt43pwdAa2VKdgrjcVb3Z2Jj0bn0iWhNem1ZOLF9mjGbCvn3WL6Mker4';
    }
  }
}

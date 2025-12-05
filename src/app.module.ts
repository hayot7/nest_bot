import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TelegrafModule } from 'nestjs-telegraf';
import { BotService } from './bot';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), 
    TelegrafModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const token = configService.get<string>('BOT_TOKEN');
        if (!token) {
          throw new Error('BOT_TOKEN is not set in .env');
        }
        return {
          token,
        };
      },
      inject: [ConfigService],
    }),
  ],
  providers: [BotService],
})
export class AppModule {}

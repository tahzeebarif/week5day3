import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { NotificationsGateway } from './notifications.gateway';
import * as dotenv from 'dotenv';
dotenv.config();

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'fallback_secret',
    }),
  ],
  providers: [NotificationsGateway],
  exports: [NotificationsGateway],  // Export so ReviewsService, RepliesService etc. can inject it
})
export class NotificationsModule {}

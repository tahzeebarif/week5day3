import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config'; // Pehle se tha
import { ReviewsModule } from './reviews/reviews.module';
import { RepliesModule } from './replies/replies.module';
import { LikesModule } from './likes/likes.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    // 1. IS LINE KO ADD KAREN: Taake poore app mein .env files load ho saken
    ConfigModule.forRoot({
      isGlobal: true, // Is se har jagah baar baar import nahi karna parega
    }),

    // 2. MongoDB connection
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://localhost:27017/tea-ecommerce'),
    
    AuthModule,
    NotificationsModule,
    ReviewsModule,
    RepliesModule,
    LikesModule,
  ],
})
export class AppModule {}

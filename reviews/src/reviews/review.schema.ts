import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ReviewDocument = Review & Document;

@Schema({ timestamps: true })
export class Review {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  // We store the user's name inline so we don't need to populate on every fetch
  @Prop({ required: true })
  userName: string;

  @Prop({ required: true, min: 1, max: 5 })
  rating: number;

  @Prop({ required: true, trim: true })
  text: string;

  @Prop({ default: false })
  isFlagged: boolean;  // Admin moderation

  // Array of userIds who liked this review
  @Prop({ type: [Types.ObjectId], default: [] })
  likes: Types.ObjectId[];
}

export const ReviewSchema = SchemaFactory.createForClass(Review);

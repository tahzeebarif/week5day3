import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Review, ReviewDocument } from '../reviews/review.schema';
import { NotificationsGateway } from '../notifications/notifications.gateway';

@Injectable()
export class LikesService {
  constructor(
    @InjectModel(Review.name) private reviewModel: Model<ReviewDocument>,
    private notificationsGateway: NotificationsGateway,
  ) {}

  /**
   * POST /likes/:reviewId
   * Toggles a like on a review (like if not liked, unlike if already liked).
   * If liking (not unliking), sends a DIRECT socket event to the review author.
   */
  async toggle(reviewId: string, user: { _id: string; name?: string }) {
    const review = await this.reviewModel.findById(reviewId);
    if (!review) throw new Error('Review not found');

    const userId = new Types.ObjectId(user._id);
    const alreadyLiked = review.likes.some(id => id.equals(userId));

    if (alreadyLiked) {
      // Unlike — pull userId from likes array
      review.likes = review.likes.filter(id => !id.equals(userId));
    } else {
      // Like — push userId into likes array
      review.likes.push(userId);

      // ⚡ DIRECT — notify the review author (unless they liked their own review)
      if (review.userId.toString() !== user._id) {
        this.notificationsGateway.notifyUser(review.userId.toString(), 'review:liked', {
          message: `${user.name || 'Someone'} liked your review.`,
          reviewId,
          likeCount: review.likes.length + 1,
        });
      }
    }

    await review.save();

    return {
      liked: !alreadyLiked,
      likeCount: review.likes.length,
    };
  }
}

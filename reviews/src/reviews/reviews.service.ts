import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Review, ReviewDocument } from './review.schema';
import { CreateReviewDto } from './create-review.dto';
import { NotificationsGateway } from '../notifications/notifications.gateway';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name) private reviewModel: Model<ReviewDocument>,
    private notificationsGateway: NotificationsGateway,
  ) {}

  /**
   * POST /reviews
   * Creates a review for a product and BROADCASTS it to all connected users in real-time.
   */
  async create(dto: CreateReviewDto, user: { _id: string; role: string }) {
    const review = await this.reviewModel.create({
      productId: new Types.ObjectId(dto.productId),
      userId: new Types.ObjectId(user._id),
      userName: user['name'] || 'Anonymous',
      rating: dto.rating,
      text: dto.text,
    });

    // ⚡ BROADCAST — emit to every connected socket so all users see the new review instantly
    this.notificationsGateway.broadcastNewReview({
      _id: review._id,
      productId: review.productId,
      userName: review.userName,
      rating: review.rating,
      text: review.text,
      createdAt: (review as any).createdAt,
    });

    return review;
  }

  /**
   * GET /reviews/:productId
   * Returns all non-flagged reviews for a product, newest first.
   */
  async findByProduct(productId: string) {
    return this.reviewModel
      .find({ productId: new Types.ObjectId(productId), isFlagged: false })
      .sort({ createdAt: -1 })
      .lean();
  }

  /**
   * DELETE /reviews/:id  (admin only)
   * Hard-deletes a review and notifies the author in real-time.
   */
  async remove(reviewId: string) {
    const review = await this.reviewModel.findByIdAndDelete(reviewId);
    if (!review) throw new NotFoundException('Review not found');

    // ⚡ DIRECT — notify only the review author
    this.notificationsGateway.notifyUser(review.userId.toString(), 'review:moderated', {
      message: 'Your review was removed by an admin.',
      reviewId,
    });

    return { success: true };
  }

  /**
   * PATCH /reviews/:id/flag  (admin only)
   * Flags a review as inappropriate and notifies the author.
   */
  async flag(reviewId: string) {
    const review = await this.reviewModel.findByIdAndUpdate(
      reviewId,
      { isFlagged: true },
      { new: true },
    );
    if (!review) throw new NotFoundException('Review not found');

    // ⚡ DIRECT — notify only the review author
    this.notificationsGateway.notifyUser(review.userId.toString(), 'review:moderated', {
      message: 'Your review has been flagged and is under moderation.',
      reviewId,
    });

    return review;
  }

  /** Find a single review by ID (used internally by RepliesService, LikesService) */
  async findById(reviewId: string): Promise<ReviewDocument> {
    const review = await this.reviewModel.findById(reviewId);
    if (!review) throw new NotFoundException('Review not found');
    return review;
  }

  /**
   * GET /reviews/product-reviewers/:productId
   * Returns userIds of everyone who reviewed a product.
   * Used by the bonus product-update notification.
   */
  async getReviewerIds(productId: string): Promise<string[]> {
    const reviews = await this.reviewModel
      .find({ productId: new Types.ObjectId(productId) })
      .select('userId')
      .lean();
    return reviews.map(r => r.userId.toString());
  }
}

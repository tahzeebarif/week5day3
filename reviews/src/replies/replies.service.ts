import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Reply, ReplyDocument } from './reply.schema';
import { CreateReplyDto } from './create-reply.dto';
import { ReviewsService } from '../reviews/reviews.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';

@Injectable()
export class RepliesService {
  constructor(
    @InjectModel(Reply.name) private replyModel: Model<ReplyDocument>,
    private reviewsService: ReviewsService,
    private notificationsGateway: NotificationsGateway,
  ) {}

  /**
   * POST /replies
   * Saves a reply and sends a DIRECT socket notification to the review owner.
   * Only the review owner gets notified — not everyone.
   */
  async create(dto: CreateReplyDto, user: { _id: string }) {
    // Look up the review so we know who owns it
    const review = await this.reviewsService.findById(dto.reviewId);

    const reply = await this.replyModel.create({
      reviewId: new Types.ObjectId(dto.reviewId),
      userId: new Types.ObjectId(user._id),
      userName: user['name'] || 'Anonymous',
      text: dto.text,
    });

    // ⚡ DIRECT — only emit to the review owner's socket
    // If the replier IS the owner, skip the notification (no self-spam)
    if (review.userId.toString() !== user._id) {
      this.notificationsGateway.notifyUser(review.userId.toString(), 'reply:new', {
        message: `${user['name'] || 'Someone'} replied to your review.`,
        reviewId: dto.reviewId,
        reply: {
          _id: reply._id,
          userName: reply.userName,
          text: reply.text,
          createdAt: (reply as any).createdAt,
        },
      });
    }

    return reply;
  }

  /**
   * GET /replies/:reviewId
   * Returns all replies for a specific review.
   */
  async findByReview(reviewId: string) {
    return this.replyModel
      .find({ reviewId: new Types.ObjectId(reviewId) })
      .sort({ createdAt: 1 })
      .lean();
  }
}

import { Controller, Get, Post, Param, Body, UseGuards, Request } from '@nestjs/common';
import { RepliesService } from './replies.service';
import { CreateReplyDto } from './create-reply.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('replies')
export class RepliesController {
  constructor(private readonly repliesService: RepliesService) {}

  /**
   * POST /replies
   * Logged-in user posts a reply to an existing review.
   * The review owner is notified in real-time via Socket.IO.
   */
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreateReplyDto, @Request() req) {
    return this.repliesService.create(dto, req.user);
  }

  /**
   * GET /replies/:reviewId
   * Public — fetch all replies for a review.
   */
  @Get(':reviewId')
  findByReview(@Param('reviewId') reviewId: string) {
    return this.repliesService.findByReview(reviewId);
  }
}

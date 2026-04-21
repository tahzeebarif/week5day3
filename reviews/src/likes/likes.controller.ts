import { Controller, Post, Param, UseGuards, Request } from '@nestjs/common';
import { LikesService } from './likes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('likes')
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  /**
   * POST /likes/:reviewId
   * Toggles like/unlike on a review.
   * The review author gets a real-time socket notification when liked.
   */
  @UseGuards(JwtAuthGuard)
  @Post(':reviewId')
  toggle(@Param('reviewId') reviewId: string, @Request() req) {
    return this.likesService.toggle(reviewId, req.user);
  }
}

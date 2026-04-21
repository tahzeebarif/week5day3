import {
  Controller, Get, Post, Delete, Patch,
  Param, Body, UseGuards, Request, UnauthorizedException
} from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './create-review.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  /**
   * POST /reviews
   * Sirf logged-in users review de sakte hain.
   */
  @UseGuards(JwtAuthGuard)
  @Post()
  async create(@Body() dto: CreateReviewDto, @Request() req) {
    // Debugging ke liye check: Kya user request mein aa raha hai?
    if (!req.user) {
      throw new UnauthorizedException('User session not found or expired');
    }
    return this.reviewsService.create(dto, req.user);
  }

  /**
   * GET /reviews/:productId
   * Ye public hai, koi bhi dekh sakta hai.
   */
  @Get(':productId')
  findByProduct(@Param('productId') productId: string) {
    return this.reviewsService.findByProduct(productId);
  }

  /**
   * DELETE /reviews/:id
   * Sirf Admin delete kar sakta hai.
   */
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.reviewsService.remove(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Patch(':id/flag')
  flag(@Param('id') id: string) {
    return this.reviewsService.flag(id);
  }
}
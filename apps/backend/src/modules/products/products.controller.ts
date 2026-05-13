import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ProductsService } from './products.service';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { JwtPayload } from '@/common/auth/jwt.strategy';

@Controller('products')
export class ProductsController {
  constructor(private productsService: ProductsService) {}

  @Get()
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '12',
    @Query('search') search?: string,
    @Query('category') category?: string,
  ) {
    return this.productsService.findAll(
      parseInt(page),
      parseInt(limit),
      search,
      category,
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }

  @Post(':id/reviews')
  @UseGuards(AuthGuard('jwt'))
  createReview(
    @Param('id') productId: string,
    @CurrentUser() user: JwtPayload,
    @Body() data: { rating: number; comment?: string },
  ) {
    return this.productsService.createReview(productId, user.sub, data);
  }
}

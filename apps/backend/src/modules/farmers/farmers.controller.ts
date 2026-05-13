import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FarmersService } from './farmers.service';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { JwtPayload } from '@/common/auth/jwt.strategy';
import { Roles, RolesGuard } from '@/common/auth/roles.guard';

@Controller('farmer')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class FarmersController {
  constructor(private farmersService: FarmersService) {}

  @Get('farm')
  @Roles('FARMER')
  getFarmProfile(@CurrentUser() user: JwtPayload) {
    return this.farmersService.getFarmProfile(user.sub);
  }

  @Put('farm')
  @Roles('FARMER')
  updateFarm(@CurrentUser() user: JwtPayload, @Body() data: any) {
    return this.farmersService.updateFarm(user.sub, data);
  }

  @Get('products')
  @Roles('FARMER')
  getFarmerProducts(@CurrentUser() user: JwtPayload) {
    return this.farmersService.getFarmerProducts(user.sub);
  }

  @Post('products')
  @Roles('FARMER')
  createProduct(@CurrentUser() user: JwtPayload, @Body() data: any) {
    return this.farmersService.createProduct(user.sub, data);
  }

  @Put('products/:id')
  @Roles('FARMER')
  updateProduct(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() data: any,
  ) {
    return this.farmersService.updateProduct(id, user.sub, data);
  }

  @Delete('products/:id')
  @Roles('FARMER')
  deleteProduct(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.farmersService.deleteProduct(id, user.sub);
  }

  @Get('orders')
  @Roles('FARMER')
  getFarmerOrders(@CurrentUser() user: JwtPayload) {
    return this.farmersService.getFarmerOrders(user.sub);
  }

  @Put('orders/:id')
  @Roles('FARMER')
  updateOrderStatus(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body('status') status: string,
  ) {
    return this.farmersService.updateOrderStatus(id, user.sub, status);
  }

  @Get('stats')
  @Roles('FARMER')
  getFarmerStats(@CurrentUser() user: JwtPayload) {
    return this.farmersService.getFarmerStats(user.sub);
  }
}

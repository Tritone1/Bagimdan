import {
  Controller,
  Post,
  Body,
  Headers,
  RawBody,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { CheckoutService } from './checkout.service';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { JwtPayload } from '@/common/auth/jwt.strategy';

@Controller('checkout')
export class CheckoutController {
  constructor(private checkoutService: CheckoutService) {}

  @Post('session')
  @UseGuards(AuthGuard('jwt'))
  createCheckoutSession(
    @CurrentUser() user: JwtPayload,
    @Body() data: any,
  ) {
    return this.checkoutService.createCheckoutSession(user.sub, data);
  }

  @Post('webhook')
  async handleWebhook(
    @Headers('stripe-signature') signature: string,
    @RawBody() body: any,
  ) {
    return this.checkoutService.handleWebhook(signature, body);
  }
}

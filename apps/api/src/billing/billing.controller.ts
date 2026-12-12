import { Body, Controller, Get, Headers, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import {
  PERMISSIONS,
  createOrderSchema,
  createPromoSchema,
  promoQuoteSchema,
  type CreateOrderDto,
  type CreatePromoDto,
  type PromoQuoteDto,
} from '@ea/shared';
import { CurrentUser, Public, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { BillingService } from './billing.service.js';
import { PaymeService } from './payme.service.js';
import { ClickService, type ClickBody } from './click.service.js';

@ApiTags('billing')
@ApiBearerAuth()
@Controller('billing')
export class BillingController {
  constructor(
    private readonly billing: BillingService,
    private readonly payme: PaymeService,
    private readonly click: ClickService,
  ) {}

  @Get('me')
  @RequirePermissions(PERMISSIONS.LEARN)
  me(@CurrentUser() user: RequestUser) {
    return this.billing.me(user.id);
  }

  @Post('trial')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.LEARN)
  trial(@CurrentUser() user: RequestUser) {
    return this.billing.startTrial(user.id);
  }

  @Post('promo/quote')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @RequirePermissions(PERMISSIONS.LEARN)
  quote(@CurrentUser() user: RequestUser, @Body(new ZodValidationPipe(promoQuoteSchema)) dto: PromoQuoteDto) {
    return this.billing.quote(user.id, dto);
  }

  @Post('orders')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @RequirePermissions(PERMISSIONS.LEARN)
  createOrder(@CurrentUser() user: RequestUser, @Body(new ZodValidationPipe(createOrderSchema)) dto: CreateOrderDto) {
    return this.billing.createOrder(user.id, dto);
  }

  @Get('orders/:id')
  @RequirePermissions(PERMISSIONS.LEARN)
  order(@CurrentUser() user: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.billing.order(user.id, id);
  }

  /* --------- provider callbacks: public, authenticated by provider signatures --------- */

  @Post('payme')
  @Public()
  @SkipThrottle()
  @HttpCode(200)
  @ApiExcludeEndpoint()
  paymeRpc(@Headers('authorization') auth: string | undefined, @Body() body: Record<string, unknown>) {
    return this.payme.handle(auth, body);
  }

  @Post('click/prepare')
  @Public()
  @SkipThrottle()
  @HttpCode(200)
  @ApiExcludeEndpoint()
  clickPrepare(@Body() body: ClickBody) {
    return this.click.prepare(body);
  }

  @Post('click/complete')
  @Public()
  @SkipThrottle()
  @HttpCode(200)
  @ApiExcludeEndpoint()
  clickComplete(@Body() body: ClickBody) {
    return this.click.complete(body);
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin/promo-codes')
@RequirePermissions(PERMISSIONS.BILLING_MANAGE)
export class AdminPromoController {
  constructor(private readonly billing: BillingService) {}

  @Get()
  list() {
    return this.billing.listPromos();
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body(new ZodValidationPipe(createPromoSchema)) dto: CreatePromoDto) {
    return this.billing.createPromo(user.id, dto);
  }

  @Post(':id/toggle')
  @HttpCode(200)
  toggle(@CurrentUser() user: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.billing.togglePromo(user.id, id);
  }
}

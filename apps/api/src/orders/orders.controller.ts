import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AdminGuard, CurrentUser, SessionGuard, UserGuard } from '../auth/auth.guard.js';
import type { User } from '../entities/user.entity.js';
import { DELIVERY_ZONES } from './delivery.js';
import { CreateOrderDto, OrdersQueryDto, TrackOrderDto, UpdatePaidDto, UpdateStatusDto } from './orders.dto.js';
import { OrdersService } from './orders.service.js';

@Controller()
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get('delivery-zones') zones() {
    return DELIVERY_ZONES;
  }

  @Post('orders')
  @UseGuards(ThrottlerGuard, SessionGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  create(@Body() dto: CreateOrderDto, @CurrentUser() user?: User) {
    return this.orders.create(dto, user);
  }

  @Post('orders/track')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  track(@Body() dto: TrackOrderDto) {
    return this.orders.track(dto);
  }

  @Get('orders/mine')
  @UseGuards(UserGuard)
  mine(@CurrentUser() user: User) {
    return this.orders.mine(user);
  }
}

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get('stats') stats() {
    return this.orders.stats();
  }

  @Get('orders') list(@Query() query: OrdersQueryDto) {
    return this.orders.list(query);
  }

  @Patch('orders/:id/paid') setPaid(@Param('id', ParseUUIDPipe) id: string, @Body() { paid }: UpdatePaidDto) {
    return this.orders.setPaid(id, paid);
  }

  @Patch('orders/:id') update(@Param('id', ParseUUIDPipe) id: string, @Body() { status }: UpdateStatusDto) {
    return this.orders.updateStatus(id, status);
  }
}

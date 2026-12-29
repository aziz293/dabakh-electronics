import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AdminGuard, CurrentUser, SessionGuard, UserGuard } from '../auth/auth.guard.js';
import { PdfHeaders, pdfFile } from '../pdf/response.js';
import type { User } from '../entities/user.entity.js';
import { DELIVERY_ZONES } from './delivery.js';
import { CreateOrderDto, CreateSaleDto, OrdersQueryDto, UpdateStatusDto } from './orders.dto.js';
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

  @Get('receipts/:id') @PdfHeaders() async receipt(@Param('id', ParseUUIDPipe) id: string) {
    const { name, data } = await this.orders.receipt(id);
    return pdfFile(name, data);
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

  @Post('sales') sale(@Body() dto: CreateSaleDto) {
    return this.orders.createSale(dto);
  }

  @Patch('orders/:id') update(@Param('id', ParseUUIDPipe) id: string, @Body() { status }: UpdateStatusDto) {
    return this.orders.updateStatus(id, status);
  }
}

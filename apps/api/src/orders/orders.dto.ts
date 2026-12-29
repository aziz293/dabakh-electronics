import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, Min, ValidateNested } from 'class-validator';
import { PHONE, PHONE_MESSAGE, normalizePhone, trim } from '../common.js';
import { ORDER_STATUSES, type OrderStatus } from '../entities/order.entity.js';

export class OrderLineDto {
  @IsUUID('4') productId: string;
  @IsInt() @Min(1) @Max(20, { message: '20 unités maximum par article.' }) quantity: number;
}

export class CreateOrderDto {
  @IsArray() @ArrayMinSize(1, { message: 'Votre panier est vide.' }) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => OrderLineDto)
  items: OrderLineDto[];
  @Transform(trim) @IsString() @Length(2, 80, { message: 'Saisissez votre nom complet.' }) customerName: string;
  @Transform(normalizePhone) @Matches(PHONE, { message: PHONE_MESSAGE }) phone: string;
  @IsOptional() @Transform(trim) @IsString() @Length(0, 500) note?: string;
}

export class UpdateStatusDto {
  @IsIn(ORDER_STATUSES) status: OrderStatus;
}

export class OrdersQueryDto {
  @IsOptional() @IsIn(ORDER_STATUSES) status?: OrderStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page?: number;
}

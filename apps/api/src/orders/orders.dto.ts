import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, Min, ValidateIf, ValidateNested } from 'class-validator';
import { PHONE, PHONE_MESSAGE, normalizePhone, trim } from '../common.js';
import { ORDER_STATUSES, PAYMENT_METHODS, type OrderStatus, type PaymentMethod } from '../entities/order.entity.js';
import { DELIVERY_ZONES, PICKUP } from './delivery.js';

export class OrderLineDto {
  @IsUUID('4') productId: string;
  @IsInt() @Min(1) @Max(20, { message: '20 unités maximum par article.' }) quantity: number;
}

export class CreateOrderDto {
  @IsArray() @ArrayMinSize(1, { message: 'Votre panier est vide.' }) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => OrderLineDto)
  items: OrderLineDto[];
  @Transform(trim) @IsString() @Length(2, 80, { message: 'Saisissez votre nom complet.' }) customerName: string;
  @Transform(normalizePhone) @Matches(PHONE, { message: PHONE_MESSAGE }) phone: string;
  @IsIn(DELIVERY_ZONES.map((zone) => zone.id), { message: 'Choisissez une zone de livraison.' }) zone: string;
  @ValidateIf((dto: CreateOrderDto) => dto.zone !== PICKUP) @Transform(trim) @IsString() @Length(5, 250, { message: 'Précisez l’adresse de livraison (quartier, rue, repère).' }) address: string;
  @IsOptional() @Transform(trim) @IsString() @Length(0, 500) note?: string;
  @IsIn(PAYMENT_METHODS, { message: 'Choisissez un moyen de paiement.' }) paymentMethod: PaymentMethod;
}

export class TrackOrderDto {
  @Transform(({ value }) => String(value ?? '').trim().toUpperCase()) @IsString() @Length(4, 30, { message: 'Saisissez votre numéro de commande.' }) number: string;
  @Transform(normalizePhone) @Matches(PHONE, { message: PHONE_MESSAGE }) phone: string;
}

export class UpdateStatusDto {
  @IsIn(ORDER_STATUSES) status: OrderStatus;
}

export class UpdatePaidDto {
  @IsBoolean() paid: boolean;
}

export class OrdersQueryDto {
  @IsOptional() @IsIn(ORDER_STATUSES) status?: OrderStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page?: number;
}

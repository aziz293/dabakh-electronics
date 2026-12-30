import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Matches, Max, Min, ValidateNested } from 'class-validator';
import { CONDITIONS, type Condition } from '../catalog/condition.js';
import { PHONE, PHONE_MESSAGE, normalizePhone, trim } from '../common.js';
import { ORDER_STATUSES, type OrderStatus } from '../entities/order.entity.js';

export const MAX_QUANTITY = 20;

export class OrderLineDto {
  @IsUUID('4') productId: string;
  @IsOptional() @IsUUID('4') colorId?: string;
  @IsOptional() @IsUUID('4') capacityId?: string;
  @IsInt() @Min(1) @Max(MAX_QUANTITY, { message: `${MAX_QUANTITY} unités maximum par article.` }) quantity: number;
}

export class CreateOrderDto {
  @IsArray() @ArrayMinSize(1, { message: 'Votre panier est vide.' }) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => OrderLineDto)
  items: OrderLineDto[];
  @Transform(trim) @IsString() @Length(2, 80, { message: 'Saisissez votre nom complet.' }) customerName: string;
  @Transform(normalizePhone) @Matches(PHONE, { message: PHONE_MESSAGE }) phone: string;
  @IsOptional() @Transform(trim) @IsString() @Length(0, 500) note?: string;
}

export class SaleLineDto {
  /** Renseigné si l'article vient du catalogue. */
  @IsOptional() @IsUUID('4') productId?: string;
  @IsOptional() @IsUUID('4') colorId?: string;
  @IsOptional() @IsUUID('4') capacityId?: string;
  @Transform(trim) @IsString() @Length(2, 200, { message: 'Saisissez le nom de chaque article.' }) name: string;
  @IsInt({ message: 'Saisissez le prix de chaque article.' }) @Min(0) @Max(100_000_000) unitPrice: number;
  @IsOptional() @IsIn(CONDITIONS) condition?: Condition | null;
  @IsOptional() @IsInt() @Min(0) @Max(120) warrantyMonths?: number | null;
  @IsInt({ message: 'Quantité invalide.' }) @Min(1, { message: 'Quantité invalide.' }) @Max(999, { message: 'Quantité invalide.' }) quantity: number;
}

export class CreateSaleDto {
  @IsArray() @ArrayMinSize(1, { message: 'Ajoutez au moins un article.' }) @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => SaleLineDto)
  items: SaleLineDto[];
  @Transform(trim) @IsString() @Length(2, 80, { message: 'Saisissez le nom du client.' }) customerName: string;
  @IsOptional() @Transform(normalizePhone) @Matches(PHONE, { message: PHONE_MESSAGE }) phone?: string;
  @IsOptional() @Transform(trim) @IsString() @Length(0, 500) note?: string;
  @Matches(/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, { message: 'Date de vente invalide.' }) soldOn: string;
}

export class UpdateStatusDto {
  @IsIn(ORDER_STATUSES) status: OrderStatus;
}

export class OrdersQueryDto {
  @IsOptional() @IsIn(ORDER_STATUSES) status?: OrderStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page?: number;
}

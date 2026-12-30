import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsHexColor, IsIn, IsInt, IsObject, IsOptional, IsString, IsUUID, Length, Matches, Max, Min, ValidateNested } from 'class-validator';
import { trim } from '../common.js';
import { CONDITIONS, type Condition } from './condition.js';

const list = ({ value }: { value: unknown }) =>
  (Array.isArray(value) ? value : String(value).split(',')).map((entry) => String(entry).trim()).filter(Boolean);

export const SORTS = ['recent', 'price_asc', 'price_desc', 'name'] as const;

export class ProductQueryDto {
  @IsOptional() @IsString() @Length(0, 80) q?: string;
  @IsOptional() @IsString() @Length(1, 80) category?: string;
  @IsOptional() @Transform(list) @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) brand?: string[];
  @IsOptional() @Transform(list) @IsArray() @ArrayMaxSize(3) @IsIn(CONDITIONS, { each: true }) condition?: Condition[];
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(2_000_000_000) min?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(2_000_000_000) max?: number;
  @IsOptional() @IsIn(['1']) promo?: string;
  @IsOptional() @IsIn(['1']) stock?: string;
  @IsOptional() @IsIn(['1']) featured?: string;
  @IsOptional() @IsIn(SORTS) sort?: (typeof SORTS)[number];
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10_000) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(48) limit?: number;
}

export class IdsQueryDto {
  @Transform(list) @IsArray() @ArrayMaxSize(50) @IsUUID('4', { each: true }) ids: string[];
}

export class SpecDto {
  @Transform(trim) @IsString() @Length(1, 60) label: string;
  @Transform(trim) @IsString() @Length(1, 200) value: string;
}

const PHOTO = /^\/api\/uploads\/[\w-]+\.(jpg|png|webp)$/;

export class ColorDto {
  @IsOptional() @IsUUID('4') id?: string;
  @Transform(trim) @IsString() @Length(1, 40, { message: 'Donnez un nom à chaque couleur.' }) name: string;
  @Matches(/^#[\da-f]{6}$/i, { message: 'Teinte invalide.' }) hex: string;
  @IsInt({ message: 'Indiquez le stock de chaque couleur.' }) @Min(0, { message: 'Le stock ne peut pas être négatif.' }) @Max(100_000) stock: number;
  @IsArray() @ArrayMaxSize(8, { message: '8 photos maximum par couleur.' }) @Matches(PHOTO, { each: true }) images: string[];
}

export class CapacityDto {
  @IsOptional() @IsUUID('4') id?: string;
  @Transform(trim) @IsString() @Length(1, 40, { message: 'Donnez un nom à chaque capacité.' }) name: string;
  @IsInt({ message: 'Indiquez le prix de chaque capacité.' }) @Min(1, { message: 'Le prix doit être supérieur à 0.' }) @Max(100_000_000) price: number;
  @IsOptional() @IsInt({ message: 'L’ancien prix doit être un nombre entier.' }) @Min(1) @Max(100_000_000) oldPrice?: number | null;
  /** Ignoré si le produit a des couleurs. */
  @IsInt({ message: 'Indiquez le stock de chaque capacité.' }) @Min(0, { message: 'Le stock ne peut pas être négatif.' }) @Max(100_000) stock: number;
  @IsOptional() @IsObject() stocks?: Record<string, unknown>;
}

export class ProductDto {
  @Transform(trim) @IsString() @Length(2, 140, { message: 'Le nom doit contenir entre 2 et 140 caractères.' }) name: string;
  @Transform(trim) @IsString() @Length(1, 60, { message: 'Indiquez la marque.' }) brand: string;
  @Transform(trim) @IsString() @Length(1, 5000, { message: 'Ajoutez une description.' }) description: string;
  @IsInt({ message: 'Le prix doit être un nombre entier.' }) @Min(1, { message: 'Le prix doit être supérieur à 0.' }) @Max(100_000_000) price: number;
  @IsOptional() @IsInt({ message: 'L’ancien prix doit être un nombre entier.' }) @Min(1) @Max(100_000_000) oldPrice: number | null;
  @IsInt({ message: 'Le stock doit être un nombre entier.' }) @Min(0, { message: 'Le stock ne peut pas être négatif.' }) @Max(100_000) stock: number;
  @IsIn(CONDITIONS, { message: 'Choisissez l’état du produit.' }) condition: Condition;
  @IsOptional() @IsInt() @Min(0) @Max(120) warrantyMonths?: number | null;
  @IsUUID('4', { message: 'Choisissez une catégorie.' }) categoryId: string;
  @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => SpecDto) specs: SpecDto[];
  @IsArray() @ArrayMaxSize(8, { message: '8 photos maximum.' }) @Matches(PHOTO, { each: true }) images: string[];
  /** Absent : les couleurs déjà enregistrées ne changent pas. */
  @IsOptional() @IsArray() @ArrayMaxSize(12, { message: '12 couleurs maximum.' }) @ValidateNested({ each: true }) @Type(() => ColorDto) colors?: ColorDto[];
  /** Absent : les capacités déjà enregistrées ne changent pas. */
  @IsOptional() @IsArray() @ArrayMaxSize(8, { message: '8 capacités maximum.' }) @ValidateNested({ each: true }) @Type(() => CapacityDto) capacities?: CapacityDto[];
  @IsOptional() @IsHexColor() color?: string;
  @IsBoolean() featured: boolean;
  @IsBoolean() active: boolean;
}


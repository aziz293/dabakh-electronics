import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, Length, Matches } from 'class-validator';
import { trim } from '../common.js';

export class PostDto {
  @Transform(trim) @IsString() @Length(5, 120, { message: 'Le titre doit contenir entre 5 et 120 caractères.' }) title: string;
  @Transform(trim) @IsString() @Length(10, 220, { message: 'Le résumé doit contenir entre 10 et 220 caractères.' }) summary: string;
  @Transform(trim) @IsString() @Length(20, 30_000, { message: 'Le texte doit contenir entre 20 et 30 000 caractères.' }) body: string;
  @IsOptional() @Matches(/^\/api\/uploads\/[\w-]+\.(jpg|png|webp)$/) image?: string | null;
  @IsOptional() @IsString() @Length(1, 80) categorySlug?: string | null;
  @IsBoolean() published: boolean;
}

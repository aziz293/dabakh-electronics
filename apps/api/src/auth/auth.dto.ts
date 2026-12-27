import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Length, Matches } from 'class-validator';
import { PHONE, PHONE_MESSAGE, normalizePhone, trim } from '../common.js';

export class LoginDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Adresse e-mail invalide.' })
  email: string;

  @IsString() @Length(1, 128, { message: 'Saisissez votre mot de passe.' })
  password: string;
}

export class RegisterDto extends LoginDto {
  @Transform(trim) @IsString() @Length(2, 80, { message: 'Saisissez votre nom complet.' })
  name: string;

  @IsOptional() @Transform(normalizePhone) @Matches(PHONE, { message: PHONE_MESSAGE })
  phone?: string;

  @IsString() @Length(8, 128, { message: 'Le mot de passe doit contenir au moins 8 caractères.' })
  declare password: string;
}

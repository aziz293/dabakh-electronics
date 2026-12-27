import { Body, ConflictException, Controller, Get, HttpCode, Post, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity.js';
import { env } from '../env.js';
import { LoginDto, RegisterDto } from './auth.dto.js';
import { CurrentUser, SESSION_COOKIE, SessionGuard } from './auth.guard.js';
import { hashPassword, verifyPassword } from './password.js';

const WEEK = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: env.production, path: '/' } as const;

@Controller('auth')
export class AuthController {
  constructor(
    private readonly jwt: JwtService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  @Post('register')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    if (await this.users.existsBy({ email: dto.email })) throw new ConflictException('Un compte existe déjà avec cette adresse e-mail.');
    const user = await this.users.save(
      this.users.create({ name: dto.name, email: dto.email, phone: dto.phone ?? null, passwordHash: await hashPassword(dto.password) }),
    );
    return this.openSession(user, res);
  }

  @Post('login')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const user = await this.users.createQueryBuilder('u').addSelect('u.passwordHash').where('u.email = :email', { email: dto.email }).getOne();
    if (!user || !(await verifyPassword(dto.password, user.passwordHash))) throw new UnauthorizedException('E-mail ou mot de passe incorrect.');
    return this.openSession(user, res);
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(SESSION_COOKIE, cookieOptions);
  }

  /** Renvoie toujours 200 : { user: null } pour un visiteur. */
  @Get('me')
  @UseGuards(SessionGuard)
  me(@CurrentUser() user?: User) {
    return { user: user ? present(user) : null };
  }

  private async openSession(user: User, res: Response) {
    const token = await this.jwt.signAsync({ sub: user.id });
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: WEEK });
    return { user: present(user) };
  }
}

function present({ id, name, email, phone, role }: User) {
  return { id, name, email, phone, role };
}

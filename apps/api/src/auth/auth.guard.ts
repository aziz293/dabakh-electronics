import { CanActivate, createParamDecorator, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity.js';

export const SESSION_COOKIE = 'dabakh_session';

type RequestWithUser = Request & { user?: User };

/** Lit la session si elle existe, sans l'exiger. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token: unknown = request.cookies?.[SESSION_COOKIE];
    if (typeof token === 'string') {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token).catch(() => null);
      if (payload) request.user = (await this.users.findOneBy({ id: payload.sub })) ?? undefined;
    }
    return true;
  }
}

@Injectable()
export class UserGuard extends SessionGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    if (!context.switchToHttp().getRequest<RequestWithUser>().user) throw new UnauthorizedException('Connectez-vous pour continuer.');
    return true;
  }
}

@Injectable()
export class AdminGuard extends UserGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    if (context.switchToHttp().getRequest<RequestWithUser>().user?.role !== 'admin') throw new ForbiddenException('Accès réservé à l’administration.');
    return true;
  }
}

export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<RequestWithUser>().user);

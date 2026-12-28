import {
  CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import type { AuthenticatedUserDto } from '../../../application/dtos/auth/authenticated-user.dto';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../../../domain/repositories/user.repository';
import { AUTH_INSTANCE, AUTH_MODULES } from '../../../infrastructure/services/auth.factory';
import type {
  BetterAuthInstance,
  BetterAuthModules,
} from '../../../infrastructure/services/better-auth-loader.service';

interface RequestWithUser extends IncomingMessage {
  user?: AuthenticatedUserDto;
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(AUTH_INSTANCE) private readonly auth: BetterAuthInstance,
    @Inject(AUTH_MODULES) private readonly modules: BetterAuthModules,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const headers = this.modules.fromNodeHeaders(request.headers);
    const session = await this.auth.api.getSession({ headers });
    if (!session?.user?.id) {
      throw new UnauthorizedException('Debes iniciar sesión para acceder a este recurso');
    }

    const user = await this.userRepository.findActiveById(session.user.id);
    if (!user || !user.isActive || user.deletedAt !== null) {
      throw new UnauthorizedException('Debes iniciar sesión para acceder a este recurso');
    }

    request.user = {
      id: user.id,
      name: user.name,
      lastName: user.lastName,
      userName: user.userName,
      email: user.email,
      phone: user.phone,
      role: [...user.role],
      emailVerified: user.emailVerified,
    };
    return true;
  }
}

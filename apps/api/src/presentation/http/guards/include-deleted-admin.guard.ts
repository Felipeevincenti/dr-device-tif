import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthenticatedUserDto } from '../../../application/dtos/auth/authenticated-user.dto';
import { Role } from '../../../domain/enums/role.enum';
import { AuthGuard } from './auth.guard';

interface RequestWithQueryAndUser {
  query?: Record<string, unknown>;
  user?: AuthenticatedUserDto;
}

@Injectable()
export class IncludeDeletedAdminGuard implements CanActivate {
  constructor(private readonly authGuard: AuthGuard) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithQueryAndUser>();
    if (request.query?.include_deleted !== 'true') {
      return true;
    }

    await this.authGuard.canActivate(context);

    if (!request.user?.role.includes(Role.ADMINISTRATOR)) {
      throw new ForbiddenException('No tienes permisos suficientes para acceder a este recurso');
    }

    return true;
  }
}

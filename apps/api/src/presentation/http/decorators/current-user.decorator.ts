import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthenticatedUserDto } from '../../../application/dtos/auth/authenticated-user.dto';

interface AuthenticatedRequest {
  user?: AuthenticatedUserDto;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUserDto | undefined => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user;
  },
);

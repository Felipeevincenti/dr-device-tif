import { httpClient, type HttpClient } from '@/services/http-client';
import type {
  RequestPasswordResetDto,
  RequestPasswordResetResponseDto,
  ResetPasswordRequestDto,
  ResetPasswordResponseDto,
  SignInRequestDto,
  SignInResponseDto,
  SignUpRequestDto,
  SignUpResponseDto,
} from '@/types/auth.type';
import type { AuthenticatedUserDto } from '@/types/authenticated-user.type';

interface AuthSessionPayload {
  user?: AuthenticatedUserDto | null;
}

export function createAuthService(client: HttpClient = httpClient) {
  return {
    async getCurrentUser(): Promise<AuthenticatedUserDto | null> {
      try {
        const response = await client.get<AuthSessionPayload | null>(
          '/api/auth/get-session',
        );
        return response?.user ?? null;
      } catch {
        // Treat unauthenticated (401) or unreachable API during offline/parallel FE work as visitor state.
        return null;
      }
    },

    async signUp(payload: SignUpRequestDto): Promise<SignUpResponseDto> {
      const cleanPhone = payload.phone?.trim();
      const body: SignUpRequestDto = {
        name: payload.name,
        last_name: payload.last_name,
        user_name: payload.user_name,
        email: payload.email,
        password: payload.password,
        role: payload.role,
        ...(cleanPhone ? { phone: cleanPhone } : {}),
      };

      return client.post<SignUpResponseDto, SignUpRequestDto>(
        '/api/auth/sign-up/email',
        body,
      );
    },

    async signIn(payload: SignInRequestDto): Promise<SignInResponseDto> {
      return client.post<SignInResponseDto, SignInRequestDto>(
        '/api/auth/sign-in/email',
        {
          email: payload.email,
          password: payload.password,
        },
      );
    },

    async signOut(): Promise<void> {
      await client.post<unknown, Record<string, never>>(
        '/api/auth/sign-out',
        {},
      );
    },

    async requestPasswordReset(
      payload: RequestPasswordResetDto,
    ): Promise<RequestPasswordResetResponseDto> {
      return client.post<
        RequestPasswordResetResponseDto,
        RequestPasswordResetDto
      >('/api/auth/request-password-reset', {
        email: payload.email,
        redirect_to: payload.redirect_to,
      });
    },

    async resetPassword(
      payload: ResetPasswordRequestDto,
    ): Promise<ResetPasswordResponseDto> {
      return client.post<ResetPasswordResponseDto, ResetPasswordRequestDto>(
        '/api/auth/reset-password',
        {
          token: payload.token,
          new_password: payload.new_password,
        },
      );
    },
  };
}

export const authService = createAuthService();

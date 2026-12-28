import { httpClient, type HttpClient } from '@/services/http-client';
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
  };
}

export const authService = createAuthService();

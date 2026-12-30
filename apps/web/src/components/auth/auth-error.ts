import { ApiClientError } from '@/services/api-error';

export interface AuthErrorState {
  message: string;
  code: string | null;
}

export function extractAuthError(
  error: unknown,
  fallbackMessage: string,
): AuthErrorState | null {
  if (!error) {
    return null;
  }
  if (error instanceof ApiClientError) {
    return {
      message: error.message,
      code: error.code,
    };
  }
  return {
    message: fallbackMessage,
    code: null,
  };
}

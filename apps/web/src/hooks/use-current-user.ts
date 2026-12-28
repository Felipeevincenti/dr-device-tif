'use client';

import { useQuery } from '@tanstack/react-query';
import type { Role } from '@/enums/role.enum';
import { authService } from '@/services/auth.service';
import type { AuthenticatedUserDto } from '@/types/authenticated-user.type';

export const CURRENT_USER_QUERY_KEY = ['auth', 'current-user'] as const;

export interface CurrentUserState {
  user: AuthenticatedUserDto | null;
  roles: Role[];
  isAuthenticated: boolean;
  isLoading: boolean;
}

export function useCurrentUser(): CurrentUserState {
  const query = useQuery<AuthenticatedUserDto | null>({
    queryKey: CURRENT_USER_QUERY_KEY,
    queryFn: () => authService.getCurrentUser(),
    staleTime: 60_000,
    retry: false,
  });

  const user = query.data ?? null;

  return {
    user,
    roles: user?.role ?? [],
    isAuthenticated: user !== null,
    isLoading: query.isPending,
  };
}

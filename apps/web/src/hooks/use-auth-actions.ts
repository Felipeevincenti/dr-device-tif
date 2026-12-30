'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { CURRENT_USER_QUERY_KEY } from '@/hooks/use-current-user';
import { useNotify } from '@/hooks/use-notify';
import { POST_AUTH_FALLBACK_PATH } from '@/lib/auth-validation';
import { authService } from '@/services/auth.service';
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

const REGISTER_SUCCESS_MESSAGE =
  'Cuenta creada correctamente. Ya iniciaste sesión.';
const LOGIN_SUCCESS_MESSAGE = 'Inicio de sesión exitoso.';
const LOGIN_REACTIVATED_MESSAGE =
  'Tu cuenta fue reactivada dentro del plazo de 30 días. Las órdenes y ofertas canceladas y la cuenta de cobro desvinculada no se restauran.';
const LOGOUT_SUCCESS_MESSAGE = 'Sesión cerrada correctamente.';
const RESET_PASSWORD_SUCCESS_MESSAGE =
  'Contraseña actualizada correctamente. Ya puedes iniciar sesión.';

export function useSignUp() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const router = useRouter();

  return useMutation<SignUpResponseDto, unknown, SignUpRequestDto>({
    mutationFn: (payload) => authService.signUp(payload),
    onSuccess: async (data) => {
      await queryClient.cancelQueries({ queryKey: CURRENT_USER_QUERY_KEY });
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, data.user);
      notify.success(REGISTER_SUCCESS_MESSAGE);
      router.push(POST_AUTH_FALLBACK_PATH);
    },
  });
}

export function useSignIn() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const router = useRouter();

  return useMutation<SignInResponseDto, unknown, SignInRequestDto>({
    mutationFn: (payload) => authService.signIn(payload),
    onSuccess: async (data) => {
      await queryClient.cancelQueries({ queryKey: CURRENT_USER_QUERY_KEY });
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, data.user);
      if (data.reactivated) {
        notify.info(LOGIN_REACTIVATED_MESSAGE);
      } else {
        notify.success(LOGIN_SUCCESS_MESSAGE);
      }
      router.push(POST_AUTH_FALLBACK_PATH);
    },
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const router = useRouter();

  return useMutation<void, unknown, void>({
    mutationFn: () => authService.signOut(),
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey: CURRENT_USER_QUERY_KEY });
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);
      notify.success(LOGOUT_SUCCESS_MESSAGE);
      router.push('/login');
    },
    onError: (error) => {
      notify.fromApiError(error, 'No se pudo cerrar la sesión.');
    },
  });
}

export function useRequestPasswordReset() {
  const notify = useNotify();

  return useMutation<
    RequestPasswordResetResponseDto,
    unknown,
    RequestPasswordResetDto
  >({
    mutationFn: (payload) => authService.requestPasswordReset(payload),
    onSuccess: (data) => {
      notify.info(data.message);
    },
  });
}

export function useResetPassword() {
  const notify = useNotify();
  const router = useRouter();

  return useMutation<
    ResetPasswordResponseDto,
    unknown,
    ResetPasswordRequestDto
  >({
    mutationFn: (payload) => authService.resetPassword(payload),
    onSuccess: () => {
      notify.success(RESET_PASSWORD_SUCCESS_MESSAGE);
      router.push('/login');
    },
  });
}

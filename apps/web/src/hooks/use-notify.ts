'use client';

import { useMemo } from 'react';
import { toast } from 'react-toastify';
import { ApiClientError } from '@/services/api-error';

export interface NotifyApi {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  warning: (message: string) => void;
  fromApiError: (error: unknown, fallbackMessage?: string) => void;
}

const DEFAULT_ERROR_MESSAGE = 'Ocurrió un error al procesar la solicitud.';

export function useNotify(): NotifyApi {
  return useMemo(
    () => ({
      success: (message: string) => {
        toast.success(message);
      },
      error: (message: string) => {
        toast.error(message);
      },
      info: (message: string) => {
        toast.info(message);
      },
      warning: (message: string) => {
        toast.warning(message);
      },
      fromApiError: (
        error: unknown,
        fallbackMessage: string = DEFAULT_ERROR_MESSAGE,
      ) => {
        if (error instanceof ApiClientError) {
          toast.error(error.message);
          return;
        }
        toast.error(fallbackMessage);
      },
    }),
    [],
  );
}

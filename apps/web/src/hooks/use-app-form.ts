'use client';

import {
  useForm,
  type FieldValues,
  type UseFormProps,
  type UseFormReturn,
} from 'react-hook-form';

export function useAppForm<TFieldValues extends FieldValues>(
  props?: UseFormProps<TFieldValues>,
): UseFormReturn<TFieldValues> {
  return useForm<TFieldValues>({
    mode: 'onBlur',
    reValidateMode: 'onChange',
    ...props,
  });
}

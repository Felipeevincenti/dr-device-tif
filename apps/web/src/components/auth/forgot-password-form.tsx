'use client';

import { Mail } from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Button } from '@/components/ui/button';
import {
  FormField,
  buildFieldDescribedBy,
} from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { useAppForm } from '@/hooks/use-app-form';
import { validateEmail } from '@/lib/auth-validation';

interface ForgotPasswordFormValues {
  email: string;
}

export interface ForgotPasswordFormProps {
  onSubmit: (email: string) => Promise<void> | void;
  isSubmitting?: boolean;
  serverError?: string | null;
  successMessage?: string | null;
  labelledBy?: string;
}

export function ForgotPasswordForm({
  onSubmit,
  isSubmitting = false,
  serverError = null,
  successMessage = null,
  labelledBy,
}: ForgotPasswordFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useAppForm<ForgotPasswordFormValues>({
    defaultValues: {
      email: '',
    },
  });

  const handleValidSubmit = handleSubmit(async (values) => {
    await onSubmit(values.email.trim().toLowerCase());
  });

  return (
    <form
      method="post"
      noValidate
      aria-labelledby={labelledBy}
      onSubmit={handleValidSubmit}
      className="flex flex-col gap-5"
    >
      {serverError ? <AlertBanner variant="error">{serverError}</AlertBanner> : null}
      {successMessage ? (
        <AlertBanner variant="success">{successMessage}</AlertBanner>
      ) : null}

      <FormField
        id="forgot-email"
        label="Correo electrónico"
        hint="Te enviaremos un enlace temporal si el correo está registrado."
        hintId="forgot-email-hint"
        error={errors.email?.message}
        errorId="forgot-email-error"
      >
        <Input
          id="forgot-email"
          type="email"
          required
          placeholder="nombre@ejemplo.com"
          leadingIcon={<Mail className="h-[18px] w-[18px]" />}
          autoComplete="email"
          spellCheck={false}
          enterKeyHint="done"
          aria-invalid={errors.email ? true : false}
          aria-describedby={buildFieldDescribedBy(
            'forgot-email-hint',
            'forgot-email-error',
            Boolean(errors.email),
          )}
          {...register('email', {
            validate: validateEmail,
          })}
        />
      </FormField>

      <Button
        type="submit"
        size="lg"
        className="mt-1 w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Enviando enlace...' : 'Enviar enlace de recuperación'}
      </Button>
    </form>
  );
}

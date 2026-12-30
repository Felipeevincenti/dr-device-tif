'use client';

import {
  AtSign,
  Mail,
  Phone,
  User,
  UserRound,
  Wrench,
} from 'lucide-react';
import { AlertBanner } from '@/components/ui/alert-banner';
import { Button } from '@/components/ui/button';
import {
  FormField,
  buildFieldDescribedBy,
} from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Role } from '@/enums/role.enum';
import { useAppForm } from '@/hooks/use-app-form';
import {
  normalizeOptionalPhone,
  validateEmail,
  validateOptionalPhone,
  validatePassword,
  validateRequiredText,
  validateUserName,
} from '@/lib/auth-validation';
import type { SelfAssignableRole, SignUpRequestDto } from '@/types/auth.type';

interface RegisterFormValues {
  role: SelfAssignableRole;
  name: string;
  last_name: string;
  user_name: string;
  email: string;
  phone: string;
  password: string;
}

const SELF_ASSIGNABLE_ROLE_OPTIONS: readonly {
  id: string;
  value: SelfAssignableRole;
  label: string;
  description: string;
  icon: typeof UserRound;
}[] = [
  {
    id: 'register-role-customer',
    value: Role.CUSTOMER,
    label: 'Cliente',
    description: 'Publica órdenes y compara presupuestos.',
    icon: UserRound,
  },
  {
    id: 'register-role-technician',
    value: Role.TECHNICIAN,
    label: 'Técnico',
    description: 'Acredita certificaciones y envía presupuestos.',
    icon: Wrench,
  },
];

export interface RegisterFormProps {
  onSubmit: (payload: SignUpRequestDto) => Promise<void> | void;
  isSubmitting?: boolean;
  serverError?: string | null;
  labelledBy?: string;
}

export function RegisterForm({
  onSubmit,
  isSubmitting = false,
  serverError = null,
  labelledBy,
}: RegisterFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useAppForm<RegisterFormValues>({
    defaultValues: {
      role: Role.CUSTOMER,
      name: '',
      last_name: '',
      user_name: '',
      email: '',
      phone: '',
      password: '',
    },
  });

  const handleValidSubmit = handleSubmit(async (values) => {
    const normalizedPhone = normalizeOptionalPhone(values.phone);
    const payload: SignUpRequestDto = {
      name: values.name.trim(),
      last_name: values.last_name.trim(),
      user_name: values.user_name.trim(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
      role: values.role,
      ...(normalizedPhone !== undefined ? { phone: normalizedPhone } : {}),
    };

    await onSubmit(payload);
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

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-[var(--color-ink)]">
          Tipo de cuenta
        </legend>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {SELF_ASSIGNABLE_ROLE_OPTIONS.map((option) => {
            const Icon = option.icon;
            return (
              <div
                key={option.value}
                className="flex items-start gap-2.5 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-3 transition-colors duration-150 ease-out hover:border-[var(--color-border-strong)] has-[:checked]:border-[var(--color-primary)] has-[:checked]:bg-[var(--color-primary-soft)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--color-primary)]"
              >
                <input
                  id={option.id}
                  type="radio"
                  value={option.value}
                  className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-primary)] focus-visible:outline-none"
                  {...register('role', {
                    required: 'Selecciona un tipo de cuenta.',
                  })}
                />
                <label
                  htmlFor={option.id}
                  className="flex flex-1 cursor-pointer flex-col gap-1 text-sm leading-snug text-[var(--color-ink)]"
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Icon
                      className="h-4 w-4 text-[var(--color-primary)]"
                      aria-hidden="true"
                    />
                    {option.label}
                  </span>
                  <span className="text-xs leading-relaxed text-[var(--color-muted)]">
                    {option.description}
                  </span>
                </label>
              </div>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="register-name"
          label="Nombre"
          error={errors.name?.message}
          errorId="register-name-error"
        >
          <Input
            id="register-name"
            type="text"
            required
            placeholder="ej. Laura"
            leadingIcon={<User className="h-[18px] w-[18px]" />}
            autoComplete="given-name"
            enterKeyHint="next"
            aria-invalid={errors.name ? true : false}
            aria-describedby={buildFieldDescribedBy(
              undefined,
              'register-name-error',
              Boolean(errors.name),
            )}
            {...register('name', {
              validate: (value) => validateRequiredText(value, 'El nombre'),
            })}
          />
        </FormField>

        <FormField
          id="register-last-name"
          label="Apellido"
          error={errors.last_name?.message}
          errorId="register-last-name-error"
        >
          <Input
            id="register-last-name"
            type="text"
            required
            placeholder="ej. Gómez"
            leadingIcon={<User className="h-[18px] w-[18px]" />}
            autoComplete="family-name"
            enterKeyHint="next"
            aria-invalid={errors.last_name ? true : false}
            aria-describedby={buildFieldDescribedBy(
              undefined,
              'register-last-name-error',
              Boolean(errors.last_name),
            )}
            {...register('last_name', {
              validate: (value) => validateRequiredText(value, 'El apellido'),
            })}
          />
        </FormField>
      </div>

      <FormField
        id="register-user-name"
        label="Nombre de usuario"
        hint="Máximo 50 caracteres."
        hintId="register-user-name-hint"
        error={errors.user_name?.message}
        errorId="register-user-name-error"
      >
        <Input
          id="register-user-name"
          type="text"
          required
          placeholder="ej. laura.gomez"
          leadingIcon={<AtSign className="h-[18px] w-[18px]" />}
          autoComplete="username"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          aria-invalid={errors.user_name ? true : false}
          aria-describedby={buildFieldDescribedBy(
            'register-user-name-hint',
            'register-user-name-error',
            Boolean(errors.user_name),
          )}
          {...register('user_name', {
            validate: validateUserName,
          })}
        />
      </FormField>

      <FormField
        id="register-email"
        label="Correo electrónico"
        error={errors.email?.message}
        errorId="register-email-error"
      >
        <Input
          id="register-email"
          type="email"
          required
          placeholder="nombre@ejemplo.com"
          leadingIcon={<Mail className="h-[18px] w-[18px]" />}
          autoComplete="email"
          spellCheck={false}
          enterKeyHint="next"
          aria-invalid={errors.email ? true : false}
          aria-describedby={buildFieldDescribedBy(
            undefined,
            'register-email-error',
            Boolean(errors.email),
          )}
          {...register('email', {
            validate: validateEmail,
          })}
        />
      </FormField>

      <FormField
        id="register-phone"
        label="Teléfono (opcional)"
        hint="Formato E.164, ej. +5491155550000."
        hintId="register-phone-hint"
        error={errors.phone?.message}
        errorId="register-phone-error"
      >
        <Input
          id="register-phone"
          type="tel"
          placeholder="+54 911 5555-0000"
          leadingIcon={<Phone className="h-[18px] w-[18px]" />}
          autoComplete="tel"
          enterKeyHint="next"
          aria-invalid={errors.phone ? true : false}
          aria-describedby={buildFieldDescribedBy(
            'register-phone-hint',
            'register-phone-error',
            Boolean(errors.phone),
          )}
          {...register('phone', {
            validate: validateOptionalPhone,
          })}
        />
      </FormField>

      <FormField
        id="register-password"
        label="Contraseña"
        hint="Entre 8 y 16 caracteres."
        hintId="register-password-hint"
        error={errors.password?.message}
        errorId="register-password-error"
      >
        <PasswordInput
          id="register-password"
          required
          placeholder="••••••••"
          autoComplete="new-password"
          enterKeyHint="done"
          aria-invalid={errors.password ? true : false}
          aria-describedby={buildFieldDescribedBy(
            'register-password-hint',
            'register-password-error',
            Boolean(errors.password),
          )}
          {...register('password', {
            validate: validatePassword,
          })}
        />
      </FormField>

      <Button
        type="submit"
        size="lg"
        className="mt-1 w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}
      </Button>
    </form>
  );
}

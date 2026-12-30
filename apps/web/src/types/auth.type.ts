import type { Role } from '@/enums/role.enum';
import type { AuthenticatedUserDto } from '@/types/authenticated-user.type';

export type SelfAssignableRole = Role.CUSTOMER | Role.TECHNICIAN;

export interface SignUpRequestDto {
  name: string;
  last_name: string;
  user_name: string;
  email: string;
  password: string;
  phone?: string;
  role: SelfAssignableRole;
}

export interface SignUpResponseDto {
  user: AuthenticatedUserDto;
  token?: string;
}

export interface SignInRequestDto {
  email: string;
  password: string;
}

export interface SignInResponseDto {
  user: AuthenticatedUserDto;
  reactivated: boolean;
  token?: string;
}

export interface RequestPasswordResetDto {
  email: string;
  redirect_to: string;
}

export interface RequestPasswordResetResponseDto {
  status: boolean;
  message: string;
}

export interface ResetPasswordRequestDto {
  token: string;
  new_password: string;
}

export interface ResetPasswordResponseDto {
  status: boolean;
}

import type { Role } from '@/enums/role.enum';

export interface AuthenticatedUserDto {
  id: string;
  name: string;
  lastName: string;
  userName: string;
  email: string;
  phone: string | null;
  role: Role[];
  emailVerified: boolean;
}

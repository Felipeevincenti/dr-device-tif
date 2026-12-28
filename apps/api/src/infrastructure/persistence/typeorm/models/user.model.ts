import { Column, Entity, Index } from 'typeorm';
import { Role } from '../../../../domain/enums/role.enum';
import { SoftDeletedEntity } from './base.model';

@Entity('users')
@Index('uq_users_email_active', ['email'], { unique: true, where: 'is_active = true' })
@Index('uq_users_user_name_active', ['userName'], { unique: true, where: 'is_active = true' })
export class UserEntity extends SoftDeletedEntity {
  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ name: 'last_name', type: 'varchar', length: 100 })
  lastName!: string;

  @Column({ name: 'user_name', type: 'varchar', length: 50 })
  userName!: string;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({ name: 'email_verified', type: 'boolean', default: false })
  emailVerified!: boolean;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone!: string | null;

  @Column({ type: 'enum', enum: Role, enumName: 'role', array: true })
  role!: Role[];

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}

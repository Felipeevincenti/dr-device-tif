import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { ProviderAccountStatus } from '../../../../domain/enums/provider-account-status.enum';
import { Provider } from '../../../../domain/enums/provider.enum';
import { UuidEntity } from './base.model';
import { UserEntity } from './user.model';

@Entity('provider_accounts')
@Index('uq_provider_accounts_external', ['provider', 'externalProviderAccountId'], { unique: true })
export class ProviderAccountEntity extends UuidEntity {
  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'technician_id' })
  technician!: UserEntity;

  @Column({ type: 'enum', enum: Provider, enumName: 'provider' })
  provider!: Provider;

  @Column({ name: 'external_provider_account_id', type: 'varchar', length: 100 })
  externalProviderAccountId!: string;

  @Column({ type: 'enum', enum: ProviderAccountStatus, enumName: 'status_provider_accounts' })
  status!: ProviderAccountStatus;

  @Column({ name: 'access_token', type: 'text', nullable: true, select: false })
  accessToken!: string | null;

  @Column({ name: 'refresh_token', type: 'text', nullable: true, select: false })
  refreshToken!: string | null;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;
}

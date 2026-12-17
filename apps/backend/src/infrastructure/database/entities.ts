import {
  Check, Column, CreateDateColumn, Entity, Index, JoinColumn, JoinTable,
  ManyToMany, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import {
  CertificationStatus, OfferStatus, OrderStatus, PaymentStatus,
  Provider, ProviderAccountStatus, Role,
} from '../../domain/enums';

abstract class UuidEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;
}

abstract class TimestampedEntity extends UuidEntity {
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}

abstract class SoftDeletedEntity extends TimestampedEntity {
  @Column({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;
}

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

  @Column({ type: 'varchar', length: 255, select: false })
  password!: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone!: string | null;

  @Column({ type: 'enum', enum: Role, enumName: 'role', array: true })
  role!: Role[];

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive!: boolean;
}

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

@Entity('categories')
@Index('uq_categories_active_name', ['name'], { unique: true, where: 'deleted_at IS NULL' })
export class CategoryEntity extends SoftDeletedEntity {
  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;
}

@Entity('certifications')
export class CertificationEntity extends SoftDeletedEntity {
  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'technician_id' })
  technician!: UserEntity;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'reviewed_by' })
  reviewedBy!: UserEntity | null;

  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true })
  reviewedAt!: Date | null;

  @Column({ name: 'review_notes', type: 'text', nullable: true })
  reviewNotes!: string | null;

  @Column({ type: 'varchar', length: 150 })
  issuer!: string;

  @Column({ name: 'external_id', type: 'varchar', length: 100, nullable: true })
  externalId!: string | null;

  @Column({ name: 'external_url', type: 'varchar', length: 500, nullable: true })
  externalUrl!: string | null;

  @Column({ type: 'varchar', length: 150 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'enum', enum: CertificationStatus, enumName: 'status_certifications' })
  status!: CertificationStatus;

  @Column({ name: 'start_date', type: 'date' })
  startDate!: string;

  @Column({ name: 'end_date', type: 'date', nullable: true })
  endDate!: string | null;

  @ManyToMany(() => CategoryEntity)
  @JoinTable({
    name: 'certifications_categories',
    joinColumn: { name: 'certification_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'category_id', referencedColumnName: 'id' },
  })
  categories!: CategoryEntity[];
}

@Entity('orders')
export class OrderEntity extends TimestampedEntity {
  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'customer_id' })
  customer!: UserEntity;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'technician_id' })
  technician!: UserEntity | null;

  @ManyToOne(() => CategoryEntity, { nullable: false })
  @JoinColumn({ name: 'category_id' })
  category!: CategoryEntity;

  @Column({ type: 'varchar', length: 50 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'enum', enum: OrderStatus, enumName: 'status_order' })
  status!: OrderStatus;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt!: Date | null;

  @Column({ name: 'canceled_at', type: 'timestamptz', nullable: true })
  canceledAt!: Date | null;
}

@Entity('offers')
@Check('ck_offers_rating_range', '"rating" >= 1 AND "rating" <= 5')
export class OfferEntity extends TimestampedEntity {
  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'technician_id' })
  technician!: UserEntity;

  @ManyToOne(() => OrderEntity, { nullable: false })
  @JoinColumn({ name: 'order_id' })
  order!: OrderEntity;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  price!: string;

  @Column({ type: 'enum', enum: OfferStatus, enumName: 'status_offers' })
  status!: OfferStatus;

  @Column({ type: 'smallint', nullable: true })
  rating!: number | null;

  @Column({ type: 'text', nullable: true })
  review!: string | null;

  @Column({ name: 'canceled_at', type: 'timestamptz', nullable: true })
  canceledAt!: Date | null;
}

@Entity('payments')
@Index('uq_payments_operation', ['provider', 'operationId'], { unique: true })
export class PaymentEntity extends TimestampedEntity {
  @ManyToOne(() => OrderEntity, { nullable: true })
  @JoinColumn({ name: 'order_id' })
  order!: OrderEntity | null;

  @Column({ type: 'enum', enum: Provider, enumName: 'provider' })
  provider!: Provider;

  @Column({ name: 'operation_id', type: 'varchar', length: 100 })
  operationId!: string;

  @Column({ name: 'platform_fee', type: 'numeric', precision: 5, scale: 2 })
  platformFee!: string;

  @Column({ name: 'provider_fee', type: 'numeric', precision: 5, scale: 2 })
  providerFee!: string;

  @Column({ type: 'enum', enum: PaymentStatus, enumName: 'status_payments' })
  status!: PaymentStatus;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  amount!: string;
}

abstract class HistoryEntity extends UuidEntity {
  @Column({ name: 'old_data', type: 'jsonb', nullable: true })
  oldData!: Record<string, unknown> | null;

  @Column({ name: 'new_data', type: 'jsonb' })
  newData!: Record<string, unknown>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}

@Entity('history_provider_accounts')
export class ProviderAccountHistoryEntity extends HistoryEntity {
  @ManyToOne(() => ProviderAccountEntity, { nullable: false })
  @JoinColumn({ name: 'provider_account_id' })
  providerAccount!: ProviderAccountEntity;
}

@Entity('history_certifications')
export class CertificationHistoryEntity extends HistoryEntity {
  @ManyToOne(() => CertificationEntity, { nullable: false })
  @JoinColumn({ name: 'certification_id' })
  certification!: CertificationEntity;
}

@Entity('history_categories')
export class CategoryHistoryEntity extends HistoryEntity {
  @ManyToOne(() => CategoryEntity, { nullable: false })
  @JoinColumn({ name: 'category_id' })
  category!: CategoryEntity;
}

@Entity('history_orders')
export class OrderHistoryEntity extends HistoryEntity {
  @ManyToOne(() => OrderEntity, { nullable: false })
  @JoinColumn({ name: 'order_id' })
  order!: OrderEntity;
}

@Entity('history_offers')
export class OfferHistoryEntity extends HistoryEntity {
  @ManyToOne(() => OfferEntity, { nullable: false })
  @JoinColumn({ name: 'offer_id' })
  offer!: OfferEntity;
}

@Entity('history_payments')
export class PaymentHistoryEntity extends HistoryEntity {
  @ManyToOne(() => PaymentEntity, { nullable: false })
  @JoinColumn({ name: 'payment_id' })
  payment!: PaymentEntity;
}

@Entity('stored_assets')
export class StoredAssetEntity {
  @Column({ name: 'asset_id', type: 'text', primary: true })
  assetId!: string;

  @Column({ name: 'public_id', type: 'text' })
  publicId!: string;

  @Column({ name: 'resource_type', type: 'text' })
  resourceType!: string;

  @Column({ name: 'secure_url', type: 'text' })
  secureUrl!: string;

  @Column({ type: 'text' })
  purpose!: string;

  @Column({ name: 'order_id', type: 'uuid', nullable: true })
  orderId!: string | null;

  @Column({ name: 'certification_id', type: 'uuid', nullable: true })
  certificationId!: string | null;
}

export const entities = [
  UserEntity, ProviderAccountEntity, CertificationEntity, CategoryEntity,
  OrderEntity, OfferEntity, PaymentEntity, ProviderAccountHistoryEntity,
  CertificationHistoryEntity, CategoryHistoryEntity, OrderHistoryEntity,
  OfferHistoryEntity, PaymentHistoryEntity, StoredAssetEntity,
];

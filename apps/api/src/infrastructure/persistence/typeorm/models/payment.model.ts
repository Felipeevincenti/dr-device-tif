import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { PaymentStatus } from '../../../../domain/enums/payment-status.enum';
import { Provider } from '../../../../domain/enums/provider.enum';
import { TimestampedEntity } from './base.model';
import { OrderEntity } from './order.model';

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

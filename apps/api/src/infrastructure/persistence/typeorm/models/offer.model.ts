import { Check, Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { OfferStatus } from '../../../../domain/enums/offer-status.enum';
import { TimestampedEntity } from './base.model';
import { OrderEntity } from './order.model';
import { UserEntity } from './user.model';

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

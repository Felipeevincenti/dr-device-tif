import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { OrderStatus } from '../../../../domain/enums/order-status.enum';
import { TimestampedEntity } from './base.model';
import { CategoryEntity } from './category.model';
import { UserEntity } from './user.model';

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

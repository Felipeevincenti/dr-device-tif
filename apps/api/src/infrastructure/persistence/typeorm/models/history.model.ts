import { Entity, JoinColumn, ManyToOne } from 'typeorm';
import { HistoryEntity } from './base.model';
import { CategoryEntity } from './category.model';
import { CertificationEntity } from './certification.model';
import { OfferEntity } from './offer.model';
import { OrderEntity } from './order.model';
import { PaymentEntity } from './payment.model';
import { ProviderAccountEntity } from './provider-account.model';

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

import { AuthAccountTypeOrmEntity } from './auth-account.model';
import { AuthSessionTypeOrmEntity } from './auth-session.model';
import { AuthVerificationTypeOrmEntity } from './auth-verification.model';
import { CategoryEntity } from './category.model';
import { CertificationEntity } from './certification.model';
import {
  CategoryHistoryEntity,
  CertificationHistoryEntity,
  OfferHistoryEntity,
  OrderHistoryEntity,
  PaymentHistoryEntity,
  ProviderAccountHistoryEntity,
} from './history.model';
import { OfferEntity } from './offer.model';
import { OrderEntity } from './order.model';
import { PaymentEntity } from './payment.model';
import { ProviderAccountEntity } from './provider-account.model';
import { StoredAssetEntity } from './stored-asset.model';
import { UserEntity } from './user.model';

export const entities = [
  UserEntity,
  ProviderAccountEntity,
  CertificationEntity,
  CategoryEntity,
  OrderEntity,
  OfferEntity,
  PaymentEntity,
  ProviderAccountHistoryEntity,
  CertificationHistoryEntity,
  CategoryHistoryEntity,
  OrderHistoryEntity,
  OfferHistoryEntity,
  PaymentHistoryEntity,
  StoredAssetEntity,
  AuthSessionTypeOrmEntity,
  AuthAccountTypeOrmEntity,
  AuthVerificationTypeOrmEntity,
];

import { Inject, Injectable } from '@nestjs/common';
import { In, LessThan, type DataSource, type EntityManager } from 'typeorm';
import { OfferStatus } from '../../../../domain/enums/offer-status.enum';
import { OrderStatus } from '../../../../domain/enums/order-status.enum';
import { ProviderAccountStatus } from '../../../../domain/enums/provider-account-status.enum';
import type {
  AccountDeactivationTransaction,
  AccountLifecycleRepository,
  ExpiredAccountRepository,
  RelatedOrder,
} from '../../../../domain/repositories/account-lifecycle.repository';
import { AuthSessionTypeOrmEntity } from '../models/auth-session.model';
import { OfferEntity } from '../models/offer.model';
import { OrderEntity } from '../models/order.model';
import { ProviderAccountEntity } from '../models/provider-account.model';
import { UserEntity } from '../models/user.model';
import { TYPEORM_DATA_SOURCE } from './user.repository';

const OPEN_OFFER_STATUSES = [OfferStatus.PENDING, OfferStatus.DISCARDED];

class TypeOrmAccountDeactivation implements AccountDeactivationTransaction {
  constructor(private readonly manager: EntityManager) {}

  async lockAccount(userId: string): Promise<boolean> {
    const rows: unknown[] = await this.manager.query(
      'SELECT 1 FROM users WHERE id = $1 AND is_active = TRUE AND deleted_at IS NULL FOR UPDATE',
      [userId],
    );
    return rows.length > 0;
  }

  // Rows are locked in id order so that two deletions cannot deadlock on them.
  lockRelatedOrders(userId: string): Promise<RelatedOrder[]> {
    return this.manager.query(
      `SELECT id, status, customer_id AS "customerId", technician_id AS "technicianId"
         FROM orders
        WHERE customer_id = $1
           OR technician_id = $1
           OR id IN (SELECT order_id FROM offers WHERE technician_id = $1)
        ORDER BY id
          FOR UPDATE`,
      [userId],
    );
  }

  async cancelOrdersWithOffers(orderIds: string[], now: Date): Promise<void> {
    if (orderIds.length === 0) return;
    await this.manager.update(
      OrderEntity,
      { id: In(orderIds) },
      { status: OrderStatus.CANCELED, canceledAt: now, updatedAt: now },
    );
    await this.manager
      .createQueryBuilder()
      .update(OfferEntity)
      .set({ status: OfferStatus.CANCELED, canceledAt: now, updatedAt: now })
      .where('order_id IN (:...orderIds)', { orderIds })
      .andWhere('status IN (:...statuses)', { statuses: OPEN_OFFER_STATUSES })
      .execute();
  }

  async cancelTechnicianOffers(userId: string, now: Date): Promise<void> {
    await this.manager
      .createQueryBuilder()
      .update(OfferEntity)
      .set({ status: OfferStatus.CANCELED, canceledAt: now, updatedAt: now })
      .where('technician_id = :userId', { userId })
      .andWhere('status IN (:...statuses)', { statuses: OPEN_OFFER_STATUSES })
      .execute();
  }

  async reopenOrdersWithoutPendingOffers(orderIds: string[], now: Date): Promise<void> {
    if (orderIds.length === 0) return;
    await this.manager.query(
      `UPDATE orders
          SET status = $1, updated_at = $2
        WHERE id = ANY($3::uuid[])
          AND status = $4
          AND NOT EXISTS (
                SELECT 1 FROM offers WHERE offers.order_id = orders.id AND offers.status = $5
              )`,
      [OrderStatus.SEARCHING, now, orderIds, OrderStatus.PENDING, OfferStatus.PENDING],
    );
  }

  async disconnectProviderAccounts(userId: string): Promise<void> {
    await this.manager
      .createQueryBuilder()
      .update(ProviderAccountEntity)
      .set({
        status: ProviderAccountStatus.DISCONNECTED,
        accessToken: null,
        refreshToken: null,
        expiresAt: null,
      })
      .where('technician_id = :userId', { userId })
      .execute();
  }

  async markDeleted(userId: string, now: Date): Promise<void> {
    await this.manager.update(UserEntity, { id: userId }, { deletedAt: now, updatedAt: now });
  }

  async deleteSessions(userId: string): Promise<void> {
    await this.manager.delete(AuthSessionTypeOrmEntity, { userId });
  }
}

@Injectable()
export class TypeOrmAccountLifecycleRepository
  implements AccountLifecycleRepository, ExpiredAccountRepository
{
  constructor(@Inject(TYPEORM_DATA_SOURCE) private readonly dataSource: DataSource) {}

  runInTransaction<T>(
    work: (transaction: AccountDeactivationTransaction) => Promise<T>,
  ): Promise<T> {
    return this.dataSource.transaction((manager) =>
      work(new TypeOrmAccountDeactivation(manager)),
    );
  }

  async findAccountIdsDeletedBefore(cutoff: Date): Promise<string[]> {
    const users = await this.dataSource.getRepository(UserEntity).find({
      select: { id: true },
      where: { isActive: true, deletedAt: LessThan(cutoff) },
    });
    return users.map((user) => user.id);
  }

  // A single UPDATE is its own transaction.
  async inactivateIfDeletedBefore(userId: string, cutoff: Date, now: Date): Promise<boolean> {
    const result = await this.dataSource
      .getRepository(UserEntity)
      .update(
        { id: userId, isActive: true, deletedAt: LessThan(cutoff) },
        { isActive: false, updatedAt: now },
      );
    return (result.affected ?? 0) > 0;
  }
}

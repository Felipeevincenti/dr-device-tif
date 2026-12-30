import { Inject, Injectable } from '@nestjs/common';
import { OrderStatus } from '../../../domain/enums/order-status.enum';
import { UserError } from '../../../domain/errors/user.error';
import {
  ACCOUNT_LIFECYCLE_REPOSITORY,
  type AccountLifecycleRepository,
  type RelatedOrder,
} from '../../../domain/repositories/account-lifecycle.repository';

// RN-36: work that must finish before the account can be closed.
const ACTIVE_JOB_STATUSES: ReadonlySet<OrderStatus> = new Set([
  OrderStatus.IN_PROGRESS,
  OrderStatus.WORKING,
  OrderStatus.READY_TO_PAY,
]);

// RN-14: customer orders that are still waiting for a technician.
const CANCELABLE_STATUSES: ReadonlySet<OrderStatus> = new Set([
  OrderStatus.SEARCHING,
  OrderStatus.PENDING,
]);

function isActiveJobOf(userId: string, order: RelatedOrder): boolean {
  const participates = order.customerId === userId || order.technicianId === userId;
  return participates && ACTIVE_JOB_STATUSES.has(order.status);
}

@Injectable()
export class DeactivateAccountUseCase {
  constructor(
    @Inject(ACCOUNT_LIFECYCLE_REPOSITORY)
    private readonly accounts: AccountLifecycleRepository,
  ) {}

  async execute(userId: string, now: Date = new Date()): Promise<void> {
    await this.accounts.runInTransaction(async (transaction) => {
      if (!(await transaction.lockAccount(userId))) {
        throw new UserError('USER_NOT_FOUND');
      }
      const orders = await transaction.lockRelatedOrders(userId);
      if (orders.some((order) => isActiveJobOf(userId, order))) {
        throw new UserError('USER_HAS_ACTIVE_JOBS');
      }

      const ownWaiting = orders.filter(
        (order) => order.customerId === userId && CANCELABLE_STATUSES.has(order.status),
      );
      await transaction.cancelOrdersWithOffers(
        ownWaiting.map((order) => order.id),
        now,
      );
      await transaction.cancelTechnicianOffers(userId, now);

      // RN-31: someone else's order with no pending offers goes back to searching.
      const foreignPending = orders.filter(
        (order) => order.customerId !== userId && order.status === OrderStatus.PENDING,
      );
      await transaction.reopenOrdersWithoutPendingOffers(
        foreignPending.map((order) => order.id),
        now,
      );

      await transaction.disconnectProviderAccounts(userId);
      await transaction.markDeleted(userId, now);
      await transaction.deleteSessions(userId);
    });
  }
}

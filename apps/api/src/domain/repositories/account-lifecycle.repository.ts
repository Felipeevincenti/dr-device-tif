import type { OrderStatus } from '../enums/order-status.enum';

export const ACCOUNT_LIFECYCLE_REPOSITORY = Symbol('ACCOUNT_LIFECYCLE_REPOSITORY');

export interface RelatedOrder {
  id: string;
  status: OrderStatus;
  customerId: string;
  technicianId: string | null;
}

/** Operations that share one database transaction. */
export interface AccountDeactivationTransaction {
  /** Locks the account; false if it is already deleted or inactive. */
  lockAccount(userId: string): Promise<boolean>;
  /** Locks the orders the user owns, is assigned to or has offered on. */
  lockRelatedOrders(userId: string): Promise<RelatedOrder[]>;
  /** Cancels the orders and their pending or discarded offers. */
  cancelOrdersWithOffers(orderIds: string[], now: Date): Promise<void>;
  cancelTechnicianOffers(userId: string, now: Date): Promise<void>;
  reopenOrdersWithoutPendingOffers(orderIds: string[], now: Date): Promise<void>;
  disconnectProviderAccounts(userId: string): Promise<void>;
  markDeleted(userId: string, now: Date): Promise<void>;
  deleteSessions(userId: string): Promise<void>;
}

export interface AccountLifecycleRepository {
  runInTransaction<T>(work: (transaction: AccountDeactivationTransaction) => Promise<T>): Promise<T>;
}

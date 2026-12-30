import { DeactivateAccountUseCase } from '../../src/application/use-cases/users/deactivate-account.use-case';
import { OrderStatus } from '../../src/domain/enums/order-status.enum';
import type {
  AccountDeactivationTransaction,
  AccountLifecycleRepository,
} from '../../src/domain/repositories/account-lifecycle.repository';

const USER = 'user';
const NOW = new Date('2026-01-01T00:00:00Z');

function setup(orders: Array<[string, OrderStatus, string, string | null]>, found = true) {
  const transaction: jest.Mocked<AccountDeactivationTransaction> = {
    lockAccount: jest.fn().mockResolvedValue(found),
    lockRelatedOrders: jest.fn().mockResolvedValue(
      orders.map(([id, status, customerId, technicianId]) => ({
        id,
        status,
        customerId,
        technicianId,
      })),
    ),
    cancelOrdersWithOffers: jest.fn(),
    cancelTechnicianOffers: jest.fn(),
    reopenOrdersWithoutPendingOffers: jest.fn(),
    disconnectProviderAccounts: jest.fn(),
    markDeleted: jest.fn(),
    deleteSessions: jest.fn(),
  };
  const repository: AccountLifecycleRepository = {
    runInTransaction: (work) => work(transaction),
  };
  return { transaction, useCase: new DeactivateAccountUseCase(repository) };
}

describe('DeactivateAccountUseCase (CU-07)', () => {
  it('cancels waiting customer orders and technician offers, then closes the account (RN-14)', async () => {
    const { transaction, useCase } = setup([
      ['searching', OrderStatus.SEARCHING, USER, null],
      ['pending', OrderStatus.PENDING, USER, null],
      ['done', OrderStatus.COMPLETED, USER, 'other'],
      ['foreign', OrderStatus.PENDING, 'other', null],
    ]);

    await useCase.execute(USER, NOW);

    expect(transaction.cancelOrdersWithOffers).toHaveBeenCalledWith(['searching', 'pending'], NOW);
    expect(transaction.cancelTechnicianOffers).toHaveBeenCalledWith(USER, NOW);
    expect(transaction.reopenOrdersWithoutPendingOffers).toHaveBeenCalledWith(['foreign'], NOW);
    expect(transaction.disconnectProviderAccounts).toHaveBeenCalledWith(USER);
    expect(transaction.markDeleted).toHaveBeenCalledWith(USER, NOW);
    expect(transaction.deleteSessions).toHaveBeenCalledWith(USER);
  });

  it.each([OrderStatus.IN_PROGRESS, OrderStatus.WORKING, OrderStatus.READY_TO_PAY])(
    'blocks with an order in %s as customer or technician (RN-36)',
    async (status) => {
      for (const order of [
        ['job', status, USER, 'other'],
        ['job', status, 'other', USER],
      ] as Array<[string, OrderStatus, string, string]>) {
        const { transaction, useCase } = setup([order]);

        await expect(useCase.execute(USER, NOW)).rejects.toMatchObject({
          code: 'USER_HAS_ACTIVE_JOBS',
          category: 'CONFLICT',
        });
        expect(transaction.cancelOrdersWithOffers).not.toHaveBeenCalled();
        expect(transaction.markDeleted).not.toHaveBeenCalled();
      }
    },
  );

  it('ignores active orders assigned to someone else', async () => {
    const { transaction, useCase } = setup([['job', OrderStatus.WORKING, 'other', 'another']]);

    await useCase.execute(USER, NOW);

    expect(transaction.markDeleted).toHaveBeenCalled();
  });

  it('rejects an account that is already deleted or inactive', async () => {
    const { transaction, useCase } = setup([], false);

    await expect(useCase.execute(USER, NOW)).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
    expect(transaction.markDeleted).not.toHaveBeenCalled();
  });
});

import { InactivateExpiredAccountsUseCase } from '../../src/application/use-cases/users/inactivate-expired-accounts.use-case';
import type { ExpiredAccountRepository } from '../../src/domain/repositories/account-lifecycle.repository';

const NOW = new Date('2026-03-01T00:00:00Z');
const CUTOFF = new Date('2026-01-30T00:00:00Z');

describe('InactivateExpiredAccountsUseCase (CU-10, RN-35)', () => {
  it('handles each expired account on its own and keeps going after a failure', async () => {
    const repository: jest.Mocked<ExpiredAccountRepository> = {
      findAccountIdsDeletedBefore: jest.fn().mockResolvedValue(['a', 'b', 'reactivated', 'c']),
      inactivateIfDeletedBefore: jest.fn(async (id: string, _cutoff: Date, _now: Date) => {
        if (id === 'b') throw new Error('database down');
        return id !== 'reactivated';
      }),
    };

    const result = await new InactivateExpiredAccountsUseCase(repository).execute(NOW);

    expect(result).toEqual({ inactivated: 2, failed: 1 });
    expect(repository.findAccountIdsDeletedBefore).toHaveBeenCalledWith(CUTOFF);
    expect(repository.inactivateIfDeletedBefore.mock.calls).toEqual([
      ['a', CUTOFF, NOW],
      ['b', CUTOFF, NOW],
      ['reactivated', CUTOFF, NOW],
      ['c', CUTOFF, NOW],
    ]);
  });
});

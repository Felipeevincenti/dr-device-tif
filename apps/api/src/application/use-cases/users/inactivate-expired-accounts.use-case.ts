import { Inject, Injectable } from '@nestjs/common';
import { REACTIVATION_WINDOW_MS } from '../../../domain/entities/user.entity';
import {
  EXPIRED_ACCOUNT_REPOSITORY,
  type ExpiredAccountRepository,
} from '../../../domain/repositories/account-lifecycle.repository';

export interface InactivationResult {
  inactivated: number;
  failed: number;
}

@Injectable()
export class InactivateExpiredAccountsUseCase {
  constructor(
    @Inject(EXPIRED_ACCOUNT_REPOSITORY)
    private readonly accounts: ExpiredAccountRepository,
  ) {}

  async execute(now: Date = new Date()): Promise<InactivationResult> {
    const cutoff = new Date(now.getTime() - REACTIVATION_WINDOW_MS);
    const result: InactivationResult = { inactivated: 0, failed: 0 };

    // RN-35: one transaction per account, so a failure never affects the others.
    for (const id of await this.accounts.findAccountIdsDeletedBefore(cutoff)) {
      try {
        if (await this.accounts.inactivateIfDeletedBefore(id, cutoff, now)) {
          result.inactivated += 1;
        }
      } catch {
        result.failed += 1;
      }
    }
    return result;
  }
}

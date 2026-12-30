import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InactivateExpiredAccountsUseCase } from '../../application/use-cases/users/inactivate-expired-accounts.use-case';

@Injectable()
export class InactivateExpiredAccountsJob {
  private readonly logger = new Logger(InactivateExpiredAccountsJob.name);

  constructor(private readonly inactivateExpiredAccounts: InactivateExpiredAccountsUseCase) {}

  @Cron('0 3 * * *', { timeZone: 'America/Argentina/Buenos_Aires' })
  async handleSchedule(): Promise<void> {
    await this.run(new Date());
  }

  // Only counts are logged: no personal data.
  async run(now: Date): Promise<void> {
    const { inactivated, failed } = await this.inactivateExpiredAccounts.execute(now);
    const summary = `Inactivated accounts: ${inactivated}, failed: ${failed}`;
    if (failed > 0) this.logger.error(summary);
    else this.logger.log(summary);
  }
}

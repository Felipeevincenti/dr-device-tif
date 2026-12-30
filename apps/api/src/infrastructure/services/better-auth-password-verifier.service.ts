import { Inject, Injectable } from '@nestjs/common';
import type { PasswordVerifier } from '../../application/interfaces/password-verifier.interface';
import { AUTH_INSTANCE } from './auth.factory';
import type { BetterAuthInstance } from './better-auth-loader.service';

@Injectable()
export class BetterAuthPasswordVerifier implements PasswordVerifier {
  constructor(@Inject(AUTH_INSTANCE) private readonly auth: BetterAuthInstance) {}

  async verify(userId: string, password: string): Promise<boolean> {
    const context = await this.auth.$context;
    const account = await context.internalAdapter.findCredentialAccount(userId);
    if (!account?.password) return false;
    return context.password.verify({ hash: account.password, password });
  }
}

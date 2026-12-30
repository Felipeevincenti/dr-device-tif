export const PASSWORD_VERIFIER = Symbol('PASSWORD_VERIFIER');

export interface PasswordVerifier {
  verify(userId: string, password: string): Promise<boolean>;
}

export type AuthMode = 'anonymous' | 'guest' | 'account';

export interface Account {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly salt: string;
  readonly createdAt: string;
}

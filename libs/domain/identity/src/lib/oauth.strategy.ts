export interface IOAuthStrategy {
  readonly provider: 'google' | 'facebook' | 'microsoft' | 'magic-link';

  getAuthorizationUrl(state: string): Promise<string>;
  handleCallback(code: string): Promise<{
    email: string;
    firstName?: string;
    lastName?: string;
    providerId: string;
  }>;
}

export const OAUTH_STRATEGIES = Symbol('OAUTH_STRATEGIES');

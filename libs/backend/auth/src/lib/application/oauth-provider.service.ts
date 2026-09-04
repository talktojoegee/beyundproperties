import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { API_PREFIX } from '@saas/constants';
import { platformEnvRuntime } from '@saas/config';
import type { OAuthProviderName } from './oauth-state.util';

export interface OAuthProfile {
  provider: OAuthProviderName;
  providerUserId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  emailVerified: boolean;
}

@Injectable()
export class OAuthProviderService {
  constructor(private readonly configService: ConfigService) {}

  getAuthorizationUrl(provider: OAuthProviderName, state: string): string {
    const redirectUri = this.getRedirectUri(provider);

    if (provider === 'google') {
      const clientId = this.requireConfig('GOOGLE_CLIENT_ID');
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        state,
        prompt: 'select_account',
        access_type: 'online',
      });
      return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    }

    const appId = this.requireConfig('FACEBOOK_APP_ID');
    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      state,
      scope: 'email,public_profile',
      response_type: 'code',
    });
    return `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`;
  }

  async exchangeCode(
    provider: OAuthProviderName,
    code: string,
  ): Promise<OAuthProfile> {
    if (provider === 'google') {
      return this.exchangeGoogleCode(code);
    }
    return this.exchangeFacebookCode(code);
  }

  private requireConfig(key: string): string {
    const value = platformEnvRuntime.get(key)?.trim();
    if (!value) {
      throw new ServiceUnavailableException(
        `${key.replace(/_/g, ' ')} is not configured on the server.`,
      );
    }
    return value;
  }

  isProviderConfigured(provider: OAuthProviderName): boolean {
    if (provider === 'google') {
      return Boolean(
        platformEnvRuntime.get('GOOGLE_CLIENT_ID') &&
          platformEnvRuntime.get('GOOGLE_CLIENT_SECRET'),
      );
    }
    return Boolean(
      platformEnvRuntime.get('FACEBOOK_APP_ID') &&
        platformEnvRuntime.get('FACEBOOK_APP_SECRET'),
    );
  }

  private async exchangeGoogleCode(code: string): Promise<OAuthProfile> {
    const clientId = this.requireConfig('GOOGLE_CLIENT_ID');
    const clientSecret = this.requireConfig('GOOGLE_CLIENT_SECRET');
    const redirectUri = this.getRedirectUri('google');

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      throw new BadRequestException('Google sign-in failed. Please try again.');
    }

    const tokenPayload = (await tokenResponse.json()) as {
      access_token?: string;
    };
    if (!tokenPayload.access_token) {
      throw new BadRequestException('Google sign-in failed. Please try again.');
    }

    const profileResponse = await fetch(
      'https://www.googleapis.com/oauth2/v2/userinfo',
      {
        headers: { Authorization: `Bearer ${tokenPayload.access_token}` },
      },
    );

    if (!profileResponse.ok) {
      throw new BadRequestException('Google sign-in failed. Please try again.');
    }

    const profile = (await profileResponse.json()) as {
      id?: string;
      email?: string;
      given_name?: string;
      family_name?: string;
      picture?: string;
      verified_email?: boolean;
    };

    if (!profile.id || !profile.email) {
      throw new BadRequestException(
        'Google did not return an email address for this account.',
      );
    }

    return {
      provider: 'google',
      providerUserId: profile.id,
      email: profile.email.toLowerCase(),
      firstName: profile.given_name,
      lastName: profile.family_name,
      avatarUrl: profile.picture,
      emailVerified: profile.verified_email ?? true,
    };
  }

  private async exchangeFacebookCode(code: string): Promise<OAuthProfile> {
    const appId = this.requireConfig('FACEBOOK_APP_ID');
    const appSecret = this.requireConfig('FACEBOOK_APP_SECRET');
    const redirectUri = this.getRedirectUri('facebook');

    const tokenParams = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: redirectUri,
      code,
    });

    const tokenResponse = await fetch(
      `https://graph.facebook.com/v21.0/oauth/access_token?${tokenParams.toString()}`,
    );

    if (!tokenResponse.ok) {
      throw new BadRequestException(
        'Facebook sign-in failed. Please try again.',
      );
    }

    const tokenPayload = (await tokenResponse.json()) as {
      access_token?: string;
    };
    if (!tokenPayload.access_token) {
      throw new BadRequestException(
        'Facebook sign-in failed. Please try again.',
      );
    }

    const profileParams = new URLSearchParams({
      fields: 'id,email,first_name,last_name,picture',
      access_token: tokenPayload.access_token,
    });

    const profileResponse = await fetch(
      `https://graph.facebook.com/me?${profileParams.toString()}`,
    );

    if (!profileResponse.ok) {
      throw new BadRequestException(
        'Facebook sign-in failed. Please try again.',
      );
    }

    const profile = (await profileResponse.json()) as {
      id?: string;
      email?: string;
      first_name?: string;
      last_name?: string;
      picture?: { data?: { url?: string } };
    };

    if (!profile.id) {
      throw new BadRequestException(
        'Facebook sign-in failed. Please try again.',
      );
    }

    if (!profile.email) {
      throw new BadRequestException(
        'Facebook did not return an email address. Check that email permission is enabled for your Facebook app.',
      );
    }

    return {
      provider: 'facebook',
      providerUserId: profile.id,
      email: profile.email.toLowerCase(),
      firstName: profile.first_name,
      lastName: profile.last_name,
      avatarUrl: profile.picture?.data?.url,
      emailVerified: true,
    };
  }

  private getRedirectUri(provider: OAuthProviderName): string {
    const apiUrl =
      platformEnvRuntime.get('API_URL') ??
      this.configService.get<string>('API_URL') ??
      'http://localhost:3002';
    return `${apiUrl.replace(/\/$/, '')}/${API_PREFIX}/auth/oauth/${provider}/callback`;
  }
}

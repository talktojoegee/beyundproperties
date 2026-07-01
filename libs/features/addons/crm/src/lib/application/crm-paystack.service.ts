import { BadGatewayException, Injectable } from '@nestjs/common';

interface PaystackResponse<T> {
  status: boolean;
  message: string;
  data: T;
}

export interface PaystackInitializeResult {
  reference: string;
  accessCode: string;
}

export interface PaystackVerifyResult {
  status: string;
  reference: string;
  amount: number;
  currency: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class CrmPaystackService {
  private readonly baseUrl = 'https://api.paystack.co';

  async initializeTransaction(params: {
    secretKey: string;
    email: string;
    amount: number;
    reference: string;
    metadata: Record<string, string>;
  }): Promise<PaystackInitializeResult> {
    const amountInMinor = Math.round(params.amount * 100);

    const response = await this.request<{
      reference: string;
      access_code: string;
    }>(params.secretKey, '/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email: params.email,
        amount: amountInMinor,
        currency: 'NGN',
        reference: params.reference,
        metadata: params.metadata,
      }),
    });

    return {
      reference: response.reference,
      accessCode: response.access_code,
    };
  }

  async verifyTransaction(
    secretKey: string,
    reference: string,
  ): Promise<PaystackVerifyResult> {
    const response = await this.request<{
      status: string;
      reference: string;
      amount: number;
      currency: string;
      metadata?: Record<string, unknown>;
    }>(secretKey, `/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
    });

    return {
      status: response.status,
      reference: response.reference,
      amount: response.amount,
      currency: response.currency,
      metadata: response.metadata,
    };
  }

  private async request<T>(
    secretKey: string,
    path: string,
    init: RequestInit,
  ): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });

    const json = (await response.json()) as PaystackResponse<T>;
    if (!response.ok || !json.status) {
      throw new BadGatewayException(
        json.message || 'Paystack payment request failed',
      );
    }

    return json.data;
  }
}

import { ApiErrorResponse, ApiSuccessResponse } from '@saas/types';
import { sanitizeUserErrorMessage } from '@saas/types';
import { beginRequest, endRequest } from './request-progress';

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly details?: ApiErrorResponse['error']['details'],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiClientConfig {
  baseUrl: string;
  getAccessToken?: () => string | null;
  getTenantSlug?: () => string | null;
  onUnauthorized?: () => Promise<boolean>;
}

export class ApiClient {
  constructor(private readonly config: ApiClientConfig) {}

  async request<T>(
    path: string,
    init: RequestInit = {},
    retry = true,
    trackProgress = true,
  ): Promise<T> {
    const headers = new Headers(init.headers);
    const isFormData =
      typeof FormData !== 'undefined' && init.body instanceof FormData;

    if (!isFormData) {
      headers.set('Content-Type', 'application/json');
    }

    const token = this.config.getAccessToken?.();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const tenantSlug = this.config.getTenantSlug?.();
    if (tenantSlug) {
      headers.set('x-tenant-slug', tenantSlug);
    }

    if (trackProgress) {
      beginRequest();
    }

    try {
      const response = await fetch(`${this.config.baseUrl}${path}`, {
        ...init,
        headers,
        credentials: 'include',
      });

      if (response.status === 401 && retry && this.config.onUnauthorized) {
        const refreshed = await this.config.onUnauthorized();
        if (refreshed) {
          return this.request<T>(path, init, false, false);
        }
      }

      const body = (await response.json()) as
        | ApiSuccessResponse<T>
        | ApiErrorResponse;

      if (!response.ok || !body.success) {
        const errorBody = body as ApiErrorResponse;
        throw new ApiError(
          errorBody.error?.code ?? 'REQUEST_FAILED',
          sanitizeUserErrorMessage(errorBody.error?.message, {
            fallback: 'Request failed. Please try again.',
            httpStatus: response.status,
          }),
          response.status,
          errorBody.error?.details,
        );
      }

      return body.data;
    } finally {
      if (trackProgress) {
        endRequest();
      }
    }
  }

  get<T>(path: string, options?: { trackProgress?: boolean }) {
    return this.request<T>(
      path,
      { method: 'GET' },
      true,
      options?.trackProgress !== false,
    );
  }

  post<T>(path: string, data?: unknown) {
    return this.request<T>(path, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  patch<T>(path: string, data: unknown) {
    return this.request<T>(path, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  put<T>(path: string, data: unknown) {
    return this.request<T>(path, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  delete<T>(path: string) {
    return this.request<T>(path, { method: 'DELETE' });
  }

  postForm<T>(
    path: string,
    formData: FormData,
    options?: { onUploadProgress?: (percent: number) => void },
  ) {
    if (!options?.onUploadProgress) {
      return this.request<T>(path, {
        method: 'POST',
        body: formData,
      });
    }

    return this.requestFormWithProgress<T>(
      path,
      formData,
      options.onUploadProgress,
    );
  }

  private requestFormWithProgress<T>(
    path: string,
    formData: FormData,
    onUploadProgress: (percent: number) => void,
    retry = true,
  ): Promise<T> {
    beginRequest();

    return new Promise<T>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${this.config.baseUrl}${path}`);
      xhr.withCredentials = true;

      const token = this.config.getAccessToken?.();
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }
      const tenantSlug = this.config.getTenantSlug?.();
      if (tenantSlug) {
        xhr.setRequestHeader('x-tenant-slug', tenantSlug);
      }

      xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable || event.total <= 0) return;
        const percent = Math.max(
          0,
          Math.min(100, Math.round((event.loaded / event.total) * 100)),
        );
        onUploadProgress(percent);
      };

      xhr.onload = async () => {
        try {
          if (xhr.status === 401 && retry && this.config.onUnauthorized) {
            const refreshed = await this.config.onUnauthorized();
            if (refreshed) {
              resolve(
                await this.requestFormWithProgress(
                  path,
                  formData,
                  onUploadProgress,
                  false,
                ),
              );
              return;
            }
          }

          let body: ApiSuccessResponse<T> | ApiErrorResponse;
          try {
            body = JSON.parse(xhr.responseText) as
              | ApiSuccessResponse<T>
              | ApiErrorResponse;
          } catch {
            throw new ApiError(
              'REQUEST_FAILED',
              'Request failed. Please try again.',
              xhr.status || 500,
            );
          }

          if (xhr.status < 200 || xhr.status >= 300 || !body.success) {
            const errorBody = body as ApiErrorResponse;
            throw new ApiError(
              errorBody.error?.code ?? 'REQUEST_FAILED',
              sanitizeUserErrorMessage(errorBody.error?.message, {
                fallback: 'Request failed. Please try again.',
                httpStatus: xhr.status,
              }),
              xhr.status,
              errorBody.error?.details,
            );
          }

          onUploadProgress(100);
          resolve(body.data);
        } catch (error) {
          reject(error);
        } finally {
          endRequest();
        }
      };

      xhr.onerror = () => {
        endRequest();
        reject(
          new ApiError(
            'NETWORK_ERROR',
            'Network error. Please check your connection and try again.',
            0,
          ),
        );
      };

      xhr.onabort = () => {
        endRequest();
        reject(new ApiError('ABORTED', 'Upload cancelled.', 0));
      };

      xhr.send(formData);
    });
  }
}

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3002/api/v1';
  }
  return process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3002/api/v1';
}

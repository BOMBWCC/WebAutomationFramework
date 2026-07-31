import type { APIRequestContext, APIResponse } from '@playwright/test';

export type ApiRequestOptions = NonNullable<Parameters<APIRequestContext['fetch']>[1]>;

export class ApiClient {
  private disposed = false;

  private readonly baseUrl: string;

  constructor(
    private readonly context: APIRequestContext,
    baseUrl: string,
    private readonly commonHeaders: Record<string, string> = {},
  ) {
    this.baseUrl = `${baseUrl.replace(/\/+$/, '')}/`;
  }

  async request(
    method: string,
    requestPath: string,
    options: ApiRequestOptions = {},
  ): Promise<APIResponse> {
    const url = new URL(requestPath.replace(/^\/+/, ''), this.baseUrl).toString();
    const response = await this.context.fetch(url, {
      ...options,
      headers: {
        ...this.commonHeaders,
        ...(options.headers as Record<string, string> | undefined),
      },
      method,
    });

    if (!response.ok()) {
      throw new Error(
        `API request failed: ${method.toUpperCase()} ${url} returned ${response.status()} ${response.statusText()}`,
      );
    }
    return response;
  }

  async dispose(): Promise<void> {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    await this.context.dispose();
  }
}

import type { ToolId } from '@/features/tools/config';
import { ApiClientError, getApiBaseUrl } from '@/utils/authApi';

export interface ToolFeatureFlagItem {
  tool_id: string;
  enabled: boolean;
  updated_at?: string | null;
}

export interface PublicToolFlagsResponse {
  flags: Record<string, boolean>;
  items: ToolFeatureFlagItem[];
}

export interface ToolUsageStatItem {
  tool_id: string;
  enabled: boolean;
  usage_count: number;
  last_used_at: string | null;
}

export interface AdminToolStatsResponse {
  items: ToolUsageStatItem[];
  total_usages: number;
}

export interface ToolUsageRecordResponse {
  tool_id: string;
  recorded: boolean;
  usage_count: number;
}

async function requestToolsJson<T>(
  path: string,
  init: RequestInit & { accessToken?: string | null } = {},
): Promise<T> {
  const { accessToken, headers, ...rest } = init;
  const mergedHeaders = new Headers(headers);
  mergedHeaders.set('X-Requested-With', 'XMLHttpRequest');
  if (rest.body && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    mergedHeaders.set('Authorization', `Bearer ${accessToken}`);
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...rest,
      headers: mergedHeaders,
      credentials: 'include',
    });
  } catch {
    throw new ApiClientError(
      0,
      'NETWORK_ERROR',
      'Не удалось подключиться к облачному серверу.',
    );
  }

  if (!response.ok) {
    let payload: { error?: { code?: string; message?: string } } | null = null;
    try {
      payload = (await response.json()) as {
        error?: { code?: string; message?: string };
      };
    } catch {
      payload = null;
    }
    throw new ApiClientError(
      response.status,
      payload?.error?.code ?? `HTTP_${response.status}`,
      payload?.error?.message ?? 'Ошибка запроса к сервису инструментов.',
    );
  }

  return (await response.json()) as T;
}

export async function apiGetPublicToolFlags(): Promise<PublicToolFlagsResponse> {
  return requestToolsJson<PublicToolFlagsResponse>('/tools/flags', { method: 'GET' });
}

export async function apiRecordToolUsage(
  toolId: ToolId,
): Promise<ToolUsageRecordResponse> {
  return requestToolsJson<ToolUsageRecordResponse>(`/tools/${toolId}/usage`, {
    method: 'POST',
  });
}

export async function apiGetAdminToolFlags(
  accessToken: string,
): Promise<ToolFeatureFlagItem[]> {
  return requestToolsJson<ToolFeatureFlagItem[]>('/admin/tools/flags', {
    method: 'GET',
    accessToken,
  });
}

export async function apiUpdateAdminToolFlag(
  accessToken: string,
  toolId: string,
  enabled: boolean,
): Promise<ToolFeatureFlagItem> {
  return requestToolsJson<ToolFeatureFlagItem>(`/admin/tools/flags/${toolId}`, {
    method: 'PUT',
    accessToken,
    body: JSON.stringify({ enabled }),
  });
}

export async function apiGetAdminToolStats(
  accessToken: string,
): Promise<AdminToolStatsResponse> {
  return requestToolsJson<AdminToolStatsResponse>('/admin/tools/stats', {
    method: 'GET',
    accessToken,
  });
}

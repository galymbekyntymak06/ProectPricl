import { ApiClientError, getApiBaseUrl } from '@/utils/authApi';

export type CloudQuestLevel = 'beginner' | 'cautious' | 'protected';

export interface CloudQuizResult {
  id: number;
  score: number;
  level: CloudQuestLevel | string;
  created_at: string;
}

export interface CloudReportDetails {
  fingerprintScore?: number;
  questScore?: number;
  checklistScore?: number;
  uniquenessPercent?: number;
  checklistDone?: number;
  checklistTotal?: number;
  source?: string;
  [key: string]: unknown;
}

export interface CloudResultItem {
  id: number;
  user_id: number;
  privacy_index: number;
  details: CloudReportDetails;
  quiz_result: CloudQuizResult | null;
  created_at: string;
}

export interface CloudResultsListResponse {
  items: CloudResultItem[];
  total: number;
  quiz_results: CloudQuizResult[];
}

export interface CloudResultCreatePayload {
  privacy_index?: number;
  score?: number;
  level?: CloudQuestLevel;
  details: CloudReportDetails;
}

async function requestResultsJson<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'XMLHttpRequest');
  headers.set('Authorization', `Bearer ${accessToken}`);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...init,
      headers,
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
      payload?.error?.message ?? 'Ошибка выполнения запроса к облачному хранилищу.',
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function apiListResults(
  accessToken: string,
): Promise<CloudResultsListResponse> {
  return requestResultsJson<CloudResultsListResponse>('/results', accessToken, {
    method: 'GET',
  });
}

export async function apiCreateResult(
  accessToken: string,
  payload: CloudResultCreatePayload,
): Promise<CloudResultItem> {
  return requestResultsJson<CloudResultItem>('/results', accessToken, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiDeleteResult(
  accessToken: string,
  resultId: number,
): Promise<void> {
  await requestResultsJson<void>(`/results/${resultId}`, accessToken, {
    method: 'DELETE',
  });
}

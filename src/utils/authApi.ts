export type UserRole = 'user' | 'moderator' | 'admin';

export interface AuthUser {
  id: number;
  email: string;
  display_name?: string | null;
  role: UserRole;
  is_active: boolean;
  permissions?: string[];
  last_login_at?: string | null;
  created_at: string;
}

export interface AuthSessionResponse {
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
  user: AuthUser;
}

export interface ApiErrorDetail {
  field?: string;
  message?: string;
  value?: unknown;
}

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: ApiErrorDetail[];
  };
}

/** Исключение с кодом HTTP и структурированной ошибкой API */
export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return '/api';
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  let payload: ApiErrorPayload | null = null;
  try {
    payload = (await response.json()) as ApiErrorPayload;
  } catch {
    payload = null;
  }

  const code = payload?.error?.code ?? `HTTP_${response.status}`;
  const message =
    payload?.error?.message ??
    (response.status >= 500
      ? 'Сервер временно недоступен. Попробуйте чуть позже.'
      : 'Ошибка выполнения запроса.');
  return new ApiClientError(response.status, code, message, payload?.error?.details);
}

async function requestAuthJson<T>(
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
      'Не удалось подключиться к облачному серверу. Проверьте, запущен ли бэкенд.',
    );
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function apiLogin(
  email: string,
  password: string,
): Promise<AuthSessionResponse> {
  return requestAuthJson<AuthSessionResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function apiRegister(
  email: string,
  password: string,
): Promise<AuthSessionResponse> {
  return requestAuthJson<AuthSessionResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function apiRefreshSession(): Promise<AuthSessionResponse> {
  return requestAuthJson<AuthSessionResponse>('/auth/refresh', {
    method: 'POST',
  });
}

export async function apiLogout(): Promise<void> {
  await requestAuthJson<void>('/auth/logout', {
    method: 'POST',
  });
}

export async function apiGetMe(accessToken: string): Promise<AuthUser> {
  return requestAuthJson<AuthUser>('/me', {
    method: 'GET',
    accessToken,
  });
}

export async function apiUpdateMe(
  accessToken: string,
  displayName: string | null,
): Promise<AuthUser> {
  return requestAuthJson<AuthUser>('/me', {
    method: 'PATCH',
    accessToken,
    body: JSON.stringify({ display_name: displayName }),
  });
}

export async function apiChangePassword(
  accessToken: string,
  currentPassword: string,
  newPassword: string,
): Promise<AuthSessionResponse> {
  return requestAuthJson<AuthSessionResponse>('/auth/change-password', {
    method: 'POST',
    accessToken,
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  });
}

export async function apiDeleteMe(accessToken: string): Promise<void> {
  await requestAuthJson<void>('/me', {
    method: 'DELETE',
    accessToken,
  });
}

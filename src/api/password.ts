import { apiRequest } from './client';

export type ResetAudience = 'app' | 'panel';

export async function apiForgotPassword(email: string): Promise<void> {
  await apiRequest('password/forgot', { method: 'POST', body: { email } });
}

export async function apiResetPassword(payload: { token: string; email: string; password: string }): Promise<ResetAudience> {
  const data = await apiRequest<{ audience: ResetAudience }>('password/reset', { method: 'POST', body: payload });
  return data.audience;
}

import { apiRequest } from './client';

export type ApiCouponCode = { id: number; code: string; deliveredAt: string | null };

export type ApiCouponSource = 'codes' | 'store';

export type ApiDiscountType = 'percent' | 'fixed';

export type ApiCoupon = {
  id: number;
  active: boolean;
  source: ApiCouponSource;
  title: string;
  description: string | null;
  discountType: ApiDiscountType | null;
  discountValue: number | null;
  deliveredCount: number;
  coinCost: number;
  validUntil: string;
  codes: ApiCouponCode[];
};

type CouponBase = { title: string; coinCost: number; validUntil: string };

export type NewCoupon =
  | (CouponBase & { source: 'codes'; codes: string[] })
  | (CouponBase & { source: 'store'; discountType: ApiDiscountType; discountValue: number });

export type ApiStoreIntegration = {
  webhookUrl: string | null;
  key: string;
  keyHeader: string;
  verifiedAt: string | null;
  ready: boolean;
  testCode?: string;
};

export async function apiPanelCoupons(): Promise<ApiCoupon[]> {
  return apiRequest<ApiCoupon[]>('panel/coupons');
}

export async function apiCreateCoupon(coupon: NewCoupon): Promise<ApiCoupon> {
  return apiRequest<ApiCoupon>('panel/coupons', { method: 'POST', body: coupon });
}

export async function apiSetCouponActive(id: number, active: boolean): Promise<ApiCoupon> {
  return apiRequest<ApiCoupon>(`panel/coupons/${id}/status`, { method: 'PATCH', body: { active } });
}

export async function apiAddCouponCodes(id: number, codes: string[]): Promise<ApiCoupon> {
  return apiRequest<ApiCoupon>(`panel/coupons/${id}/codes`, { method: 'POST', body: { codes } });
}

export async function apiRemoveCouponCode(id: number, codeId: number): Promise<ApiCoupon> {
  return apiRequest<ApiCoupon>(`panel/coupons/${id}/codes/${codeId}`, { method: 'DELETE' });
}

export async function apiStoreIntegration(): Promise<ApiStoreIntegration> {
  return apiRequest<ApiStoreIntegration>('panel/store-integration');
}

export async function apiSaveStoreWebhook(webhookUrl: string): Promise<ApiStoreIntegration> {
  return apiRequest<ApiStoreIntegration>('panel/store-integration', { method: 'PUT', body: { webhookUrl } });
}

export async function apiRegenerateStoreKey(): Promise<ApiStoreIntegration> {
  return apiRequest<ApiStoreIntegration>('panel/store-integration/key', { method: 'POST' });
}

export async function apiTestStoreIntegration(): Promise<ApiStoreIntegration> {
  return apiRequest<ApiStoreIntegration>('panel/store-integration/test', { method: 'POST' });
}

export async function apiDisconnectStore(): Promise<ApiStoreIntegration> {
  return apiRequest<ApiStoreIntegration>('panel/store-integration', { method: 'DELETE' });
}

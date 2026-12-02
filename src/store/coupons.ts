import { useQuery } from '@tanstack/react-query';
import {
  ApiError,
  apiAddCouponCodes,
  apiCreateCoupon,
  apiDisconnectStore,
  apiPanelCoupons,
  apiRegenerateStoreKey,
  apiRemoveCouponCode,
  apiSaveStoreWebhook,
  apiSetCouponActive,
  apiStoreIntegration,
  apiTestStoreIntegration,
  type ApiCoupon,
  type ApiStoreIntegration,
  type NewCoupon,
} from '../api';
import { queryClient } from '../queries/client';
import type { CouponOffer, StoreIntegration } from '../types';

const COUPONS_KEY = ['coupons'] as const;
const STORE_KEY = ['store-integration'] as const;

function offerFromApi(coupon: ApiCoupon): CouponOffer {
  return {
    id: String(coupon.id),
    active: coupon.active,
    source: coupon.source,
    title: coupon.title,
    discountType: coupon.discountType ?? undefined,
    discountValue: coupon.discountValue ?? undefined,
    deliveredCount: coupon.deliveredCount,
    coinCost: coupon.coinCost,
    validUntil: coupon.validUntil,
    codes: coupon.codes.map((code) => ({ id: code.id, code: code.code, deliveredAt: code.deliveredAt ?? undefined })),
  };
}

function storeFromApi(api: ApiStoreIntegration): StoreIntegration {
  return {
    webhookUrl: api.webhookUrl ?? '',
    key: api.key,
    keyHeader: api.keyHeader,
    verifiedAt: api.verifiedAt ?? undefined,
    ready: api.ready,
  };
}

export function failureMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback;
  return Object.values(error.errors)[0]?.[0] ?? error.message;
}

async function refresh(): Promise<void> {
  await queryClient.invalidateQueries({ queryKey: COUPONS_KEY });
}

function keepStore(api: ApiStoreIntegration): StoreIntegration {
  const store = storeFromApi(api);
  queryClient.setQueryData(STORE_KEY, store);
  return store;
}

export async function addCouponOffer(coupon: NewCoupon): Promise<void> {
  await apiCreateCoupon(coupon);
  await refresh();
}

export async function setCouponActive(offer: CouponOffer, active: boolean): Promise<void> {
  await apiSetCouponActive(Number(offer.id), active);
  await refresh();
}

export async function addCouponCodes(offerId: string, codes: string[]): Promise<void> {
  await apiAddCouponCodes(Number(offerId), codes);
  await refresh();
}

export async function removeCouponCode(offer: CouponOffer, code: string): Promise<void> {
  const found = offer.codes.find((item) => item.code === code);
  if (found?.id) await apiRemoveCouponCode(Number(offer.id), found.id);
  await refresh();
}

export function useCouponOffers() {
  return useQuery({ queryKey: COUPONS_KEY, queryFn: async () => (await apiPanelCoupons()).map(offerFromApi) });
}

export function useStoreIntegration() {
  return useQuery({ queryKey: STORE_KEY, queryFn: async () => storeFromApi(await apiStoreIntegration()) });
}

export async function saveStoreWebhook(url: string): Promise<StoreIntegration> {
  return keepStore(await apiSaveStoreWebhook(url));
}

export async function regenerateStoreKey(): Promise<StoreIntegration> {
  return keepStore(await apiRegenerateStoreKey());
}

export async function testStoreIntegration(): Promise<string> {
  try {
    const result = await apiTestStoreIntegration();
    keepStore(result);
    return result.testCode ?? '';
  } finally {
    await queryClient.invalidateQueries({ queryKey: STORE_KEY });
  }
}

export async function disconnectStore(): Promise<StoreIntegration> {
  const store = keepStore(await apiDisconnectStore());
  await refresh();
  return store;
}

import { useCallback, useState } from 'react';
import { Gift, ListPlus, Plus, ShoppingCart, Smartphone, Store, TriangleAlert, type LucideIcon } from 'lucide-react';
import { EmptyNotice, LoadingNotice, PageSizeSelect, Pagination, Switch, Tabs } from '../../../components';
import { useCoinSettingsQuery } from '../../../queries/coins';
import { failureMessage, setCouponActive, useCouponOffers, useStoreIntegration } from '../../../store/coupons';
import { showToast } from '../../../store/toasts';
import { icon } from '../../../theme';
import type { CouponOffer } from '../../../types';
import { LOW_STOCK, availableCount, deliveredCount, discountLabel } from '../../../utils/coupons';
import { formatInt, formatLongDay, plural } from '../../../utils/format';
import { pageCountOf, pageSlice } from '../../../utils/pagination';
import { CodesModal } from './CodesModal';
import { CouponModal } from './CouponModal';
import { Journey } from './Journey';
import { StoreIntegration } from './StoreIntegration';

const HOW_IT_WORKS: { Icon: LucideIcon; title: string; text: string }[] = [
  {
    Icon: Smartphone,
    title: 'O cliente troca moedas por um cupom',
    text: 'No app, ele escolhe um dos seus cupons e paga com as moedas que ganhou avaliando.',
  },
  {
    Icon: Gift,
    title: 'Ele recebe um código só dele',
    text: 'O próximo da lista que você cadastrou ou um código criado na hora pela sua loja virtual, conforme o cupom. Nunca vai para dois clientes.',
  },
  {
    Icon: Store,
    title: 'Ele usa como qualquer cupom seu',
    text: 'No site ou no balcão. O desconto e a conferência são seus: a APROV entrega o código, mas não acompanha se ele foi usado.',
  },
];

const PAGE_SIZES = [6, 12, 24] as const;

type CouponsView = 'coupons' | 'store';

const VIEWS: { key: CouponsView; label: string }[] = [
  { key: 'coupons', label: 'Seus cupons' },
  { key: 'store', label: 'Loja virtual' },
];

type ModalState = { offer: CouponOffer | null } | null;

type OfferCardProps = { offer: CouponOffer; coinName: string; storeReady: boolean; onAddCodes: () => void; onViewCodes: () => void };

function SourceTag({ offer }: { offer: CouponOffer }) {
  const fromStore = offer.source === 'store';
  const Icon = fromStore ? ShoppingCart : ListPlus;
  return (
    <span className="inline-flex w-max items-center gap-xs rounded-pill bg-surface-alt px-sm py-xs font-semibold text-micro text-ink-muted">
      <Icon size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
      {fromStore ? 'Gerado pela loja' : 'Lista de códigos'}
    </span>
  );
}

function Warning({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-sm rounded-control bg-value-dim px-md py-sm text-caption text-ink">
      <TriangleAlert size={icon.size.sm} strokeWidth={icon.strokeWidth} className="shrink-0 text-value-deep" aria-hidden />
      {text}
    </p>
  );
}

function OfferCard({ offer, coinName, storeReady, onAddCodes, onViewCodes }: OfferCardProps) {
  const fromStore = offer.source === 'store';
  const available = availableCount(offer);
  const delivered = deliveredCount(offer);
  const low = offer.active && !fromStore && available <= LOW_STOCK;
  const [saving, setSaving] = useState(false);

  const toggle = async (next: boolean) => {
    setSaving(true);
    try {
      await setCouponActive(offer, next);
      showToast('success', next ? `"${offer.title}" ativado. Já aparece no app.` : `"${offer.title}" inativado. Saiu do app.`);
    } catch (error) {
      showToast('error', failureMessage(error, 'Não deu para mudar o cupom agora.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className={`flex flex-col gap-lg rounded-card p-lg ${offer.active ? 'bg-surface shadow-card' : 'border border-border bg-surface-alt'}`}>
      <div className="flex flex-col gap-xs">
        <div className="flex items-start justify-between gap-md">
          <SourceTag offer={offer} />
          <div className={saving ? 'pointer-events-none opacity-50' : ''}>
            <Switch
              checked={offer.active}
              onChange={(next) => void toggle(next)}
              label={`${offer.title} ${offer.active ? 'ativo' : 'inativo'}`}
              text={offer.active ? 'Ativo' : 'Inativo'}
            />
          </div>
        </div>
        <span className="font-display font-semibold text-subtitle text-ink">{offer.title}</span>
        <span className="text-caption text-ink-muted">
          {fromStore ? `${discountLabel(offer)}, ` : ''}
          {formatInt(offer.coinCost)} {coinName}, vale até {formatLongDay(offer.validUntil)}
        </span>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-md border-t border-border pt-md">
        <dl className="flex gap-xl">
          <div className="flex flex-col">
            <dt className="text-caption text-ink-muted">{fromStore ? 'Códigos' : 'Disponíveis'}</dt>
            <dd className="font-display font-semibold text-title text-ink">{fromStore ? 'Na hora' : formatInt(available)}</dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-caption text-ink-muted">Entregues</dt>
            <dd className="font-display font-semibold text-title text-ink">{formatInt(delivered)}</dd>
          </div>
        </dl>
        {fromStore ? null : (
          <div className="flex items-center gap-lg">
            <button type="button" onClick={onViewCodes} className="font-semibold text-caption text-ink-muted hover:text-ink">
              Ver códigos
            </button>
            <button
              type="button"
              onClick={onAddCodes}
              className="inline-flex items-center gap-xs font-semibold text-caption text-primary hover:text-primary-press"
            >
              <Plus size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
              Adicionar códigos
            </button>
          </div>
        )}
      </div>

      {!offer.active ? (
        <p className="text-caption text-ink-muted">Inativo: não aparece no app. Quem já resgatou continua com o código.</p>
      ) : null}
      {offer.active && fromStore && !storeReady ? (
        <Warning text="A loja virtual está desconectada ou sem teste: este cupom saiu do app até você testar a conexão de novo, na aba Loja virtual." />
      ) : null}
      {low ? (
        <Warning
          text={
            available === 0
              ? 'Os códigos acabaram: o cupom saiu do app até você adicionar mais.'
              : `${available === 1 ? 'Resta' : 'Restam'} ${plural(available, 'código', 'códigos')}. Adicione mais para os clientes continuarem resgatando.`
          }
        />
      ) : null}
    </li>
  );
}

export default function CouponsScreen() {
  const coin = useCoinSettingsQuery().data;
  const offersQuery = useCouponOffers();
  const offers = offersQuery.data ?? [];
  const [modal, setModal] = useState<ModalState>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const closeCodes = useCallback(() => setViewingId(null), []);
  const closeModal = useCallback(() => setModal(null), []);
  const coinName = coin?.name || 'moedas';
  const viewingOffer = offers.find((o) => o.id === viewingId);
  const storeReady = useStoreIntegration().data?.ready ?? false;
  const [view, setView] = useState<CouponsView>('coupons');
  const pageCount = pageCountOf(offers.length, pageSize);
  const currentPage = Math.min(page, pageCount);
  const pageOffers = pageSlice(offers, currentPage, pageSize);
  const firstShown = (currentPage - 1) * pageSize + 1;
  const lastShown = firstShown + pageOffers.length - 1;

  const changePageSize = (size: number) => {
    setPageSize(size);
    setPage(1);
  };

  if (offersQuery.isPending) {
    return (
      <div className="px-lg py-xl lg:px-xxl">
        <LoadingNotice text="Carregando os cupons..." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-lg px-lg py-xl lg:px-xxl">
      <div className="flex flex-col gap-xs">
        <h1 className="font-display font-bold text-display text-ink">Cupons</h1>
        <p className="text-ink-muted">Os cupons que o cliente troca pelas {coinName} e, se você quiser, a conexão com a sua loja virtual para gerar os códigos dos cupons automaticamente.</p>
      </div>

      <Tabs label="Seções de cupons" tabs={VIEWS} value={view} onChange={setView} />

      {view === 'coupons' ? (
        <>
          <div className="border-b border-border pb-xl">
            <Journey steps={HOW_IT_WORKS} label="Como o cliente usa os seus cupons" />
          </div>

          <section className="flex flex-col gap-md">
            <div className="flex flex-wrap items-center justify-between gap-md">
              <div className="flex flex-col gap-xs">
                <h2 className="font-display font-semibold text-title text-ink">Seus cupons</h2>
                <p className="text-caption text-ink-muted">
                  Com uma lista de códigos que você cola aqui ou com códigos que a sua loja virtual cria na hora.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal({ offer: null })}
                className="inline-flex h-control items-center gap-sm rounded-pill bg-primary px-xl font-semibold text-surface hover:bg-primary-press"
              >
                <Plus size={icon.size.md} strokeWidth={icon.strokeWidth} aria-hidden />
                Novo cupom
              </button>
            </div>
            {offers.length === 0 ? (
              <EmptyNotice
                mood="neutral"
                title="Nenhum cupom ainda"
                text="Sem cupons, os clientes juntam moedas mas não têm onde trocar. Crie o primeiro."
              />
            ) : (
              <>
                <ul className="grid gap-md lg:grid-cols-2">
                  {pageOffers.map((offer) => (
                    <OfferCard
                      key={offer.id}
                      offer={offer}
                      coinName={coinName}
                      storeReady={storeReady}
                      onAddCodes={() => setModal({ offer })}
                      onViewCodes={() => setViewingId(offer.id)}
                    />
                  ))}
                </ul>
                <div className="flex flex-col items-center gap-md border-t border-border pt-lg lg:grid lg:grid-cols-3">
                  <span aria-live="polite" className="text-caption text-ink-muted lg:justify-self-start">
                    Mostrando {firstShown} a {lastShown} de {plural(offers.length, 'cupom', 'cupons')} · Página {currentPage} de{' '}
                    {pageCount}
                  </span>
                  <Pagination page={currentPage} pageCount={pageCount} onChange={setPage} />
                  <div className="lg:col-start-3 lg:justify-self-end">
                    <PageSizeSelect value={pageSize} options={PAGE_SIZES} onChange={changePageSize} />
                  </div>
                </div>
              </>
            )}
          </section>
        </>
      ) : (
        <StoreIntegration />
      )}

      {modal ? (
        <CouponModal
          coinName={coinName}
          offer={modal.offer}
          takenCodes={offers.flatMap((o) => o.codes.map((c) => c.code))}
          storeReady={storeReady}
          onClose={closeModal}
        />
      ) : null}
      {viewingOffer ? <CodesModal offer={viewingOffer} onClose={closeCodes} /> : null}
    </div>
  );
}

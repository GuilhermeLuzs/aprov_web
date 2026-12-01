import { useCallback, useState } from 'react';
import { Gift, ListPlus, Plus, ShoppingCart, Smartphone, Store, TriangleAlert, type LucideIcon } from 'lucide-react';
import { Button, EmptyNotice, LoadingNotice, PageSizeSelect, Pagination } from '../../../components';
import { useCoinSettingsQuery } from '../../../queries/coins';
import { useCouponOffers, useStoreIntegration } from '../../../store/coupons';
import { icon } from '../../../theme';
import type { CouponOffer } from '../../../types';
import { LOW_STOCK, availableCount, deliveredCount, discountLabel } from '../../../utils/coupons';
import { formatInt, formatLongDay, plural } from '../../../utils/format';
import { pageCountOf, pageSlice } from '../../../utils/pagination';
import { CodesModal } from './CodesModal';
import { CouponModal } from './CouponModal';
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
  const low = !fromStore && available <= LOW_STOCK;

  return (
    <li className="flex flex-col gap-md rounded-card border border-border bg-surface p-lg">
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex min-w-zero flex-col gap-xs">
          <SourceTag offer={offer} />
          <span className="font-display font-semibold text-subtitle text-ink">{offer.title}</span>
          <span className="text-caption text-ink-muted">
            {fromStore ? `${discountLabel(offer)} · ` : ''}
            {formatInt(offer.coinCost)} {coinName} · vale até {formatLongDay(offer.validUntil)}
          </span>
        </div>
        {fromStore ? null : <Button label="Adicionar códigos" variant="outline" onClick={onAddCodes} />}
      </div>
      <div className="flex flex-wrap items-center gap-lg text-caption">
        {fromStore ? (
          <span className="text-ink">Cada resgate gera um código novo na sua loja</span>
        ) : (
          <span className="text-ink">
            <span className="font-semibold">{formatInt(available)}</span> {available === 1 ? 'disponível' : 'disponíveis'}
          </span>
        )}
        <span className="text-ink-muted">{plural(deliveredCount(offer), 'entregue', 'entregues')}</span>
        {fromStore ? null : (
          <button type="button" onClick={onViewCodes} className="font-semibold text-primary hover:text-primary-press">
            Ver códigos
          </button>
        )}
      </div>
      {fromStore && !storeReady ? (
        <Warning text="A loja virtual está desconectada ou sem teste: este cupom saiu do app até você testar a conexão de novo." />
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
        <p className="text-ink-muted">Como o cliente troca as {coinName} por um cupom de desconto da sua empresa.</p>
      </div>

      <ol className="grid gap-md md:grid-cols-3">
        {HOW_IT_WORKS.map((step, index) => (
          <li key={step.title} className="flex gap-md rounded-card bg-primary-dim p-lg">
            <span className="flex h-avatar-md w-avatar-md shrink-0 items-center justify-center rounded-pill bg-surface text-primary">
              <step.Icon size={icon.size.md} strokeWidth={icon.strokeWidth} aria-hidden />
            </span>
            <span className="flex flex-col gap-xs">
              <span className="font-semibold text-ink">
                {index + 1}. {step.title}
              </span>
              <span className="text-caption text-ink-muted">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>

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

      <StoreIntegration />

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

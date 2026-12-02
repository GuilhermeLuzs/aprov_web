import { useState } from 'react';
import { Info, ListPlus, ShoppingCart } from 'lucide-react';
import { AmountUnitField, Button, ChoiceGroup, Modal, TextAreaField, TextField } from '../../../components';
import { icon } from '../../../theme';
import { addCouponCodes, addCouponOffer, failureMessage } from '../../../store/coupons';
import { todayInPanel } from '../../../utils/overview';
import type { CouponOffer, CouponSource, DiscountType } from '../../../types';
import { COUPON_TITLE_MAX, parseCodes } from '../../../utils/coupons';
import { plural } from '../../../utils/format';
import { showToast } from '../../../store/toasts';

const CODES_MAX_TEXT = 20000;
const PERCENT_MAX = 100;

const SOURCE_OPTIONS = [
  {
    value: 'codes',
    label: 'Eu cadastro os códigos',
    description: 'Você cria os códigos onde quiser e cola a lista aqui. Cada resgate leva um código diferente.',
    Icon: ListPlus,
  },
  {
    value: 'store',
    label: 'Minha loja virtual gera',
    description: 'A cada resgate, o N8N cria um cupom novo na sua loja. Nunca acaba. O desconto vale para o pedido todo.',
    Icon: ShoppingCart,
  },
];

const DISCOUNT_UNITS = [
  { value: 'percent', label: '%' },
  { value: 'fixed', label: 'R$' },
];

type Props = {
  coinName: string;
  offer: CouponOffer | null;
  takenCodes: string[];
  storeReady: boolean;
  onClose: () => void;
};

type Errors = Partial<Record<'source' | 'title' | 'coinCost' | 'validUntil' | 'codes' | 'discount', string>>;

function discountProblem(type: DiscountType, text: string): string | undefined {
  const value = Number(text.replace(',', '.'));
  if (!text.trim() || !Number.isFinite(value) || value <= 0) return 'Informe o valor do desconto, maior que zero.';
  if (!/^\d+([.,]\d{1,2})?$/.test(text.trim())) return 'Use até 2 casas decimais.';
  if (type === 'percent' && value > PERCENT_MAX) return 'O desconto em porcentagem vai até 100.';
  return undefined;
}

export function CouponModal({ coinName, offer, takenCodes, storeReady, onClose }: Props) {
  const [source, setSource] = useState<CouponSource>('codes');
  const [discountType, setDiscountType] = useState<DiscountType>('percent');
  const [discount, setDiscount] = useState('');
  const [title, setTitle] = useState('');
  const [coinCost, setCoinCost] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [codesText, setCodesText] = useState('');
  const [errors, setErrors] = useState<Errors>({});

  const parsed = parseCodes(codesText, takenCodes);
  const skipped = [...parsed.repeated, ...parsed.tooLong];

  const [saving, setSaving] = useState(false);

  const save = async () => {
    const found: Errors = {};
    if (!offer) {
      if (!title.trim()) found.title = 'Diga qual é o desconto.';
      const cost = Number(coinCost);
      if (!Number.isInteger(cost) || cost < 1) found.coinCost = 'Use um número inteiro maior que zero.';
      if (!validUntil) found.validUntil = 'Informe até quando o cupom vale.';
      else if (validUntil < todayInPanel()) found.validUntil = 'A validade precisa ser hoje ou depois.';
    }
    const fromStore = !offer && source === 'store';
    if (fromStore && !storeReady) found.source = 'Conecte e teste sua loja virtual nesta tela antes de criar um cupom gerado por ela.';
    const badDiscount = fromStore ? discountProblem(discountType, discount) : undefined;
    if (badDiscount) found.discount = badDiscount;
    if (!fromStore && parsed.codes.length === 0) found.codes = 'Cole pelo menos um código novo.';
    setErrors(found);
    if (Object.keys(found).length > 0) {
      showToast(
        'error',
        offer ? 'Nenhum código adicionado. Confira a lista.' : 'Não deu para criar o cupom. Confira os campos marcados.',
      );
      return;
    }
    const added = plural(parsed.codes.length, 'código', 'códigos');
    const ignored = skipped.length > 0 ? ` ${plural(skipped.length, 'ignorado', 'ignorados')}.` : '';
    setSaving(true);
    try {
      if (offer) {
        await addCouponCodes(offer.id, parsed.codes);
        showToast(
          'success',
          `${plural(parsed.codes.length, 'código adicionado', 'códigos adicionados')} a "${offer.title}".${ignored}`,
        );
      } else if (fromStore) {
        await addCouponOffer({
          source: 'store',
          title: title.trim(),
          coinCost: Number(coinCost),
          validUntil,
          discountType,
          discountValue: Number(discount.replace(',', '.')),
        });
        showToast('success', `Cupom "${title.trim()}" criado. Cada resgate gera um código novo na sua loja.`);
      } else {
        await addCouponOffer({ source: 'codes', title: title.trim(), coinCost: Number(coinCost), validUntil, codes: parsed.codes });
        showToast('success', `Cupom "${title.trim()}" criado com ${added}.${ignored}`);
      }
      onClose();
    } catch (error) {
      showToast('error', failureMessage(error, 'Não deu para salvar agora. Tente de novo.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={offer ? `Adicionar códigos: ${offer.title}` : 'Novo cupom'}
      footer={
        <>
          <Button label="Cancelar" variant="text" onClick={onClose} />
          <Button label={saving ? 'Salvando...' : offer ? 'Adicionar códigos' : 'Criar cupom'} onClick={save} disabled={saving} />
        </>
      }
    >
      {offer ? null : (
        <>
          <ChoiceGroup
            label="De onde vêm os códigos?"
            options={SOURCE_OPTIONS}
            value={source}
            onChange={(value) => setSource(value as CouponSource)}
            error={errors.source}
          />
          <TextField
            label="Desconto"
            value={title}
            onChange={(value) => setTitle(value.slice(0, COUPON_TITLE_MAX))}
            placeholder="Ex.: 10% em qualquer pedido"
            counter={`${title.length}/${COUPON_TITLE_MAX}`}
            error={errors.title}
          />
          <div className="grid gap-md sm:grid-cols-2">
            <TextField
              label={`Custo em ${coinName}`}
              value={coinCost}
              onChange={(value) => setCoinCost(value.replace(/\D/g, '').slice(0, 5))}
              inputMode="numeric"
              placeholder="Ex.: 50"
              error={errors.coinCost}
            />
            <TextField label="Vale até" type="date" value={validUntil} onChange={setValidUntil} error={errors.validUntil} />
          </div>
        </>
      )}
      {!offer && source === 'store' ? (
        <>
          <AmountUnitField
            label="Valor do desconto na loja"
            amount={discount}
            onAmountChange={(value) => setDiscount(value.replace(/[^\d.,]/g, '').slice(0, 9))}
            unit={discountType}
            onUnitChange={(value) => setDiscountType(value as DiscountType)}
            units={DISCOUNT_UNITS}
            unitLabel="Tipo do desconto"
            placeholder="Ex.: 10"
            error={errors.discount}
          />
          <p className="flex items-start gap-sm rounded-control bg-surface-alt px-md py-sm text-caption text-ink">
            <Info size={icon.size.sm} strokeWidth={icon.strokeWidth} className="mt-xs shrink-0 text-ink-muted" aria-hidden />
            <span>
              <span className="font-semibold">O desconto vale para o pedido todo na loja.</span> Escreva o título de acordo, como
              "15% na loja online". Para desconto num produto ou categoria específica, use a lista de códigos e restrinja os
              códigos na própria loja.
            </span>
          </p>
        </>
      ) : (
        <>
          <TextAreaField
            label="Códigos"
            value={codesText}
            onChange={(value) => setCodesText(value.slice(0, CODES_MAX_TEXT))}
            maxLength={CODES_MAX_TEXT}
            rows={6}
            placeholder={'Um código por linha, do jeito que a sua loja aceita. Ex.:\nVOVO-A1B2\nVOVO-C3D4'}
            error={errors.codes}
          />
          <p className="text-caption text-ink-muted">
            {parsed.codes.length > 0 ? `${plural(parsed.codes.length, 'código novo', 'códigos novos')}. ` : ''}
            {skipped.length > 0
              ? `${plural(skipped.length, 'código ignorado', 'códigos ignorados')} por já existirem num cupom seu ou passarem de 30 caracteres.`
              : ''}
            {parsed.codes.length === 0 && skipped.length === 0
              ? 'Cada cliente que resgatar recebe um código diferente desta lista.'
              : ''}
          </p>
        </>
      )}
    </Modal>
  );
}

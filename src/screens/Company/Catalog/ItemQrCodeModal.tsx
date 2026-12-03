import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, RefreshCw } from 'lucide-react';
import { Button, EmptyNotice, LoadingNotice, Modal, Switch } from '../../../components';
import { useItemQrCode, useItemQrCodeChange } from '../../../queries/catalog';
import { icon } from '../../../theme';
import type { CatalogItem } from '../../../types';
import { plural } from '../../../utils/format';

type Props = {
  item: CatalogItem | null;
  onClose: () => void;
};

const QR_PIXELS = 1024;
const QR_MARGIN = 2;

function fileNameOf(title: string): string {
  const slug = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `qr-code-${slug || 'item'}.png`;
}

function printQrCode(title: string, image: string) {
  const page = window.open('', '_blank', 'width=480,height=640');
  if (!page) return;
  const heading = page.document.createElement('h1');
  heading.textContent = title;
  const picture = page.document.createElement('img');
  picture.src = image;
  picture.alt = `QR code de ${title}`;
  const caption = page.document.createElement('p');
  caption.textContent = 'Avalie este item no app APROV: abra o app, toque em ler QR code e aponte a câmera.';
  page.document.title = `QR code de ${title}`;
  page.document.body.style.cssText = 'font-family: sans-serif; text-align: center; padding: 24px;';
  picture.style.cssText = 'width: 70%; max-width: 360px;';
  page.document.body.append(heading, picture, caption);
  picture.onload = () => {
    page.focus();
    page.print();
  };
}

function QrCodeBody({ item }: { item: CatalogItem }) {
  const qrCode = useItemQrCode(item.id);
  const { requireQr, regenerate } = useItemQrCodeChange(item.id);
  const [image, setImage] = useState<string | null>(null);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const link = qrCode.data?.link ?? null;

  useEffect(() => {
    if (!link) return;
    let current = true;
    void QRCode.toDataURL(link, { width: QR_PIXELS, margin: QR_MARGIN, errorCorrectionLevel: 'M' }).then((url) => {
      if (current) setImage(url);
    });
    return () => {
      current = false;
    };
  }, [link]);

  if (qrCode.isPending) return <LoadingNotice text="Carregando o QR code..." />;

  if (qrCode.isError || !qrCode.data) {
    return (
      <EmptyNotice
        mood="confused"
        title="Não deu para carregar o QR code"
        text="Confira a internet e tente de novo."
        action={<Button label="Tentar de novo" variant="outline" onClick={() => void qrCode.refetch()} />}
      />
    );
  }

  const data = qrCode.data;

  const changeRequirement = (next: boolean) => {
    setNotice(null);
    requireQr.mutate(next, { onError: () => setNotice('Não deu para salvar agora. Tente de novo.') });
  };

  const regenerateCode = () => {
    setNotice(null);
    regenerate.mutate(undefined, {
      onSuccess: () => {
        setConfirmRegenerate(false);
        setNotice('QR code novo gerado. Troque os impressos: o anterior parou de funcionar.');
      },
      onError: () => setNotice('Não deu para gerar outro QR code agora. Tente de novo.'),
    });
  };

  return (
    <div className="flex flex-col gap-xl md:flex-row md:items-start">
      <div className="flex shrink-0 flex-col items-center gap-md">
        {image ? (
          <img src={image} alt={`QR code de ${data.title}`} className="size-qr-code rounded-card border border-border" />
        ) : (
          <div className="size-qr-code rounded-card bg-surface-alt" aria-hidden />
        )}
        <div className="flex gap-sm">
          <a
            href={image ?? undefined}
            download={fileNameOf(data.title)}
            aria-disabled={!image}
            className="inline-flex h-control items-center gap-sm rounded-pill border border-border px-lg font-semibold text-ink transition-colors hover:bg-surface-alt"
          >
            <Download size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
            Baixar
          </a>
          <button
            type="button"
            disabled={!image}
            onClick={() => image && printQrCode(data.title, image)}
            className="inline-flex h-control items-center gap-sm rounded-pill border border-border px-lg font-semibold text-ink transition-colors hover:bg-surface-alt disabled:opacity-50"
          >
            <Printer size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
            Imprimir
          </button>
        </div>
      </div>

      <div className="flex min-w-zero flex-col gap-lg">
        <div className="flex flex-col gap-xs">
          <h3 className="font-semibold text-ink">Como usar</h3>
          <p className="text-ink-muted">
            Imprima e deixe o QR code na embalagem, no balcão ou no cardápio. Quem avalia pelo QR code ganha o selo de
            item verificado, um bônus de XP e recebe as moedas mais rápido.
          </p>
          <p className="text-caption text-ink-muted">
            {plural(data.verifiedReviews, 'avaliação verificada', 'avaliações verificadas')} até agora.
          </p>
        </div>

        <div className="flex flex-col gap-xs">
          <Switch
            checked={data.requiresQr}
            onChange={changeRequirement}
            label="Exigir QR code para avaliar"
            text={data.requiresQr ? 'QR code obrigatório' : 'QR code opcional'}
          />
          <p className="text-caption text-ink-muted">
            Ligue só para itens entregues sempre em pessoa, como um prato no balcão ou um serviço presencial. Quem
            comprou online não tem como ler o QR code e não consegue avaliar.
          </p>
        </div>

        <div className="flex flex-col gap-sm border-t border-border pt-lg">
          {confirmRegenerate ? (
            <>
              <p className="text-ink">
                O QR code atual para de funcionar na hora, inclusive os já impressos. Gerar outro?
              </p>
              <div className="flex gap-sm">
                <Button label="Cancelar" variant="text" onClick={() => setConfirmRegenerate(false)} />
                <Button
                  label={regenerate.isPending ? 'Gerando...' : 'Gerar outro'}
                  onClick={regenerateCode}
                  disabled={regenerate.isPending}
                />
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRegenerate(true)}
              className="inline-flex w-max items-center gap-sm font-semibold text-primary hover:underline"
            >
              <RefreshCw size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
              Gerar outro QR code
            </button>
          )}
          <p className="text-caption text-ink-muted">Use se o QR code vazou, por exemplo numa foto nas redes sociais.</p>
        </div>

        {notice ? (
          <p role="status" className="text-caption text-ink">
            {notice}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function ItemQrCodeModal({ item, onClose }: Props) {
  return (
    <Modal open={item !== null} onClose={onClose} title={item ? `QR code de ${item.title}` : 'QR code'}>
      {item ? <QrCodeBody item={item} /> : null}
    </Modal>
  );
}

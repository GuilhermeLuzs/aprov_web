import { useCallback, useState, type ReactNode, type SubmitEvent } from 'react';
import { Check, CircleCheck, CircleDashed, Copy, Download, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { Button, IconButton, LoadingNotice, Modal, TextField } from '../../../components';
import {
  disconnectStore,
  failureMessage,
  regenerateStoreKey,
  saveStoreWebhook,
  testStoreIntegration,
  useStoreIntegration,
} from '../../../store/coupons';
import { showToast } from '../../../store/toasts';
import { icon } from '../../../theme';
import type { StoreIntegration as Integration } from '../../../types';
import { formatDateTime } from '../../../utils/format';

const COPIED_MS = 2000;
const TEMPLATE_PATH = '/aprov-n8n-cupom-loja.json';
const TEMPLATE_FILE = 'aprov-gerar-cupom-na-loja.json';

const STEPS = [
  'Baixe o modelo e importe no seu N8N (Workflows, Import from file).',
  'No nó "Resgate na APROV", crie uma credencial Header Auth com o nome e a chave mostrados aqui ao lado.',
  'No nó "Criar cupom na loja", troque o endereço e a chave pelos da sua loja. As notas do modelo têm exemplos para Nuvemshop, Shopify e WooCommerce.',
  'Ative o fluxo, cole aqui o endereço de produção do webhook, salve e clique em Testar conexão.',
];

const REQUEST_EXAMPLE = `{
  "event": "coupon.redeemed",
  "test": false,
  "redemptionId": "812",
  "coupon": {
    "id": "15",
    "title": "10% na loja online",
    "discountType": "percent",
    "discountValue": 10,
    "validUntil": "2026-12-31"
  },
  "company": { "id": "2", "name": "Sua empresa" }
}`;

const RESPONSE_EXAMPLE = '{ "code": "APROV7KQ2M9AB" }';

type Status = { Icon: typeof CircleCheck; text: string; className: string };

function statusOf(store: Integration): Status {
  if (store.ready && store.verifiedAt) {
    return { Icon: CircleCheck, text: `Conectada · testada em ${formatDateTime(store.verifiedAt)}`, className: 'bg-agree-dim text-agree' };
  }
  if (store.webhookUrl) return { Icon: CircleDashed, text: 'Falta testar a conexão', className: 'bg-value-dim text-ink' };
  return { Icon: CircleDashed, text: 'Não conectada', className: 'bg-surface-alt text-ink-muted' };
}

function masked(key: string): string {
  return `${key.slice(0, 10)}${'•'.repeat(Math.max(0, key.length - 14))}${key.slice(-4)}`;
}

function Card({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="flex min-w-zero flex-col gap-md rounded-card border border-border bg-surface p-lg">
      <div className="flex flex-col gap-xs">
        <h3 className="font-display font-semibold text-subtitle text-ink">{title}</h3>
        <p className="text-caption text-ink-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}

export function StoreIntegration() {
  const query = useStoreIntegration();
  const store = query.data;

  if (!store) {
    return query.isError ? (
      <p className="text-caption text-disagree">{failureMessage(query.error, 'Não deu para carregar a conexão com a loja.')}</p>
    ) : (
      <LoadingNotice text="Carregando a conexão com a loja..." />
    );
  }

  return <StoreIntegrationForm store={store} />;
}

function StoreIntegrationForm({ store }: { store: Integration }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState<'key' | 'disconnect' | null>(null);
  const [webhook, setWebhook] = useState(store.webhookUrl);
  const [webhookError, setWebhookError] = useState<string>();
  const [busy, setBusy] = useState<'save' | 'test' | 'key' | 'disconnect' | null>(null);
  const closeConfirm = useCallback(() => setConfirming(null), []);
  const status = statusOf(store);

  const run = async (kind: NonNullable<typeof busy>, action: () => Promise<void>) => {
    setBusy(kind);
    try {
      await action();
    } finally {
      setBusy(null);
    }
  };

  const copyKey = async () => {
    await navigator.clipboard.writeText(store.key);
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_MS);
  };

  const saveWebhook = (event: SubmitEvent) => {
    event.preventDefault();
    if (!webhook.trim()) {
      setWebhookError('Cole o endereço do webhook que o N8N mostra.');
      return;
    }
    void run('save', async () => {
      try {
        await saveStoreWebhook(webhook.trim());
        setWebhookError(undefined);
        showToast('success', 'Endereço salvo. Agora teste a conexão.');
      } catch (error) {
        const message = failureMessage(error, 'Não deu para salvar o endereço.');
        setWebhookError(message);
        showToast('error', message);
      }
    });
  };

  const test = () =>
    run('test', async () => {
      try {
        const code = await testStoreIntegration();
        showToast('success', `Conexão funcionando. Sua loja devolveu o código ${code}.`);
      } catch (error) {
        showToast('error', failureMessage(error, 'A loja não respondeu ao teste.'));
      }
    });

  const regenerate = () =>
    run('key', async () => {
      setConfirming(null);
      try {
        await regenerateStoreKey();
        setRevealed(true);
        showToast('success', 'Chave nova gerada. Troque no N8N e teste a conexão de novo.');
      } catch (error) {
        showToast('error', failureMessage(error, 'Não deu para gerar a chave.'));
      }
    });

  const disconnect = () =>
    run('disconnect', async () => {
      setConfirming(null);
      try {
        await disconnectStore();
        setWebhook('');
        showToast('success', 'Loja desconectada. Os cupons gerados por ela saíram do app.');
      } catch (error) {
        showToast('error', failureMessage(error, 'Não deu para desconectar.'));
      }
    });

  return (
    <section className="flex flex-col gap-md">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h2 className="font-display font-semibold text-title text-ink">Minha loja virtual</h2>
          <p className="text-caption text-ink-muted">
            Opcional. Conecte uma vez e crie cupons cujo código nasce na sua loja na hora do resgate.
          </p>
        </div>
        <span className={`inline-flex items-center gap-xs rounded-pill px-md py-xs font-semibold text-caption ${status.className}`}>
          <status.Icon size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
          {status.text}
        </span>
      </div>

      <div className="grid items-start gap-lg xl:grid-cols-2">
        <div className="flex min-w-zero flex-col gap-lg">
          <Card
            title="Como conectar"
            description="O N8N, um programa gratuito de automação, recebe o resgate, cria o cupom na sua loja e devolve o código para o cliente."
          >
            <ol className="flex flex-col gap-sm">
              {STEPS.map((step, index) => (
                <li key={step} className="flex gap-md">
                  <span className="flex h-avatar-sm w-avatar-sm shrink-0 items-center justify-center rounded-pill bg-primary-dim font-semibold text-caption text-primary">
                    {index + 1}
                  </span>
                  <span className="text-ink">{step}</span>
                </li>
              ))}
            </ol>
            <a
              href={TEMPLATE_PATH}
              download={TEMPLATE_FILE}
              className="inline-flex h-control w-max items-center gap-sm rounded-pill bg-primary px-xl font-semibold text-surface hover:bg-primary-press"
            >
              <Download size={icon.size.md} strokeWidth={icon.strokeWidth} aria-hidden />
              Baixar modelo do N8N
            </a>
          </Card>

          <Card
            title="Chave da APROV"
            description={`Vai no cabeçalho ${store.keyHeader} de cada chamada. O N8N só aceita o resgate se a chave bater. Não compartilhe.`}
          >
            <div className="flex flex-col gap-xs">
              <span className="font-semibold text-caption text-ink">Nome do cabeçalho</span>
              <code className="w-max rounded-control bg-surface-alt px-md py-xs font-mono text-caption text-ink">{store.keyHeader}</code>
            </div>
            <div className="flex items-center gap-xs rounded-control border border-border bg-surface-alt pl-md">
              <code className="sensitive min-w-zero flex-1 truncate font-mono text-caption text-ink">
                {revealed ? store.key : masked(store.key)}
              </code>
              <IconButton
                Icon={revealed ? EyeOff : Eye}
                label={revealed ? 'Esconder a chave' : 'Mostrar a chave'}
                onClick={() => setRevealed((v) => !v)}
              />
              <IconButton Icon={copied ? Check : Copy} label={copied ? 'Chave copiada' : 'Copiar a chave'} onClick={copyKey} />
            </div>
            <button
              type="button"
              onClick={() => setConfirming('key')}
              disabled={busy !== null}
              className="inline-flex w-max items-center gap-sm font-semibold text-caption text-primary hover:text-primary-press disabled:opacity-50"
            >
              <RefreshCw size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
              Gerar nova chave
            </button>
          </Card>

          <Card
            title="Endereço do webhook"
            description="A APROV chama este endereço a cada resgate de um cupom gerado pela loja. Use o endereço de produção do nó Webhook."
          >
            <form onSubmit={saveWebhook} noValidate className="flex flex-col gap-md">
              <TextField
                label="URL do webhook do N8N"
                value={webhook}
                sensitive
                onChange={setWebhook}
                placeholder="https://seu-n8n.com/webhook/aprov-cupom"
                error={webhookError}
              />
              <div className="flex flex-wrap gap-sm">
                <Button
                  label={busy === 'save' ? 'Salvando...' : 'Salvar endereço'}
                  type="submit"
                  variant="outline"
                  disabled={busy !== null || webhook.trim() === store.webhookUrl}
                />
                <Button
                  label={busy === 'test' ? 'Testando...' : 'Testar conexão'}
                  onClick={() => void test()}
                  disabled={busy !== null || !store.webhookUrl || webhook.trim() !== store.webhookUrl}
                />
                {store.webhookUrl ? (
                  <Button
                    label="Desconectar"
                    variant="text"
                    onClick={() => setConfirming('disconnect')}
                    disabled={busy !== null}
                  />
                ) : null}
              </div>
            </form>
          </Card>
        </div>

        <Card
          title="O que a APROV envia"
          description="Um POST para o endereço do webhook a cada resgate. O teste do painel manda o mesmo formato com test: true."
        >
          <pre className="overflow-x-auto rounded-control bg-surface-alt p-md font-mono text-micro text-ink">{REQUEST_EXAMPLE}</pre>
          <div className="flex flex-col gap-xs">
            <span className="font-semibold text-caption text-ink">O que o N8N responde</span>
            <pre className="overflow-x-auto rounded-control bg-surface-alt p-md font-mono text-micro text-ink">{RESPONSE_EXAMPLE}</pre>
          </div>
          <ul className="flex list-disc flex-col gap-xs pl-lg text-caption text-ink-muted">
            <li>O código tem de 3 a 60 letras, números, hífen ou sublinhado.</li>
            <li>A resposta precisa chegar em até 8 segundos.</li>
            <li>
              Se o N8N falhar, demorar ou responder outra coisa, o resgate não acontece e o cliente fica com as moedas.
            </li>
            <li>A APROV não envia nome, e-mail nem CPF do cliente.</li>
          </ul>
        </Card>
      </div>

      <Modal
        open={confirming !== null}
        onClose={closeConfirm}
        title={confirming === 'key' ? 'Gerar uma nova chave?' : 'Desconectar a loja?'}
        size="sm"
        footer={
          <>
            <Button label="Cancelar" variant="text" onClick={closeConfirm} />
            {confirming === 'key' ? (
              <Button label="Gerar nova chave" onClick={() => void regenerate()} />
            ) : (
              <Button label="Desconectar" onClick={() => void disconnect()} />
            )}
          </>
        }
      >
        <p className="text-ink">
          {confirming === 'key'
            ? 'A chave atual para de funcionar na hora. Os cupons gerados pela loja saem do app até você colar a nova no N8N e testar a conexão.'
            : 'Os cupons gerados pela loja saem do app na hora. Os cupons com lista de códigos continuam.'}
        </p>
      </Modal>
    </section>
  );
}

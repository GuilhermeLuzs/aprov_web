import { useCallback, useState, type ReactNode, type SubmitEvent } from 'react';
import { Check, ChevronDown, CircleCheck, CircleDashed, Copy, Download, Ellipsis, Eye, EyeOff, FileCode, RefreshCw, UserCog } from 'lucide-react';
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
import { FlowDiagram, type FlowNodeId } from './FlowDiagram';
import { StoreGuide } from './StoreGuide';
import { StoreIntro } from './StoreIntro';

const COPIED_MS = 2000;
const TEMPLATE_PATH = '/aprov-n8n-cupom-loja.json';
const TEMPLATE_FILE = 'aprov-gerar-cupom-na-loja.json';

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
    return { Icon: CircleCheck, text: `Conectada, testada em ${formatDateTime(store.verifiedAt)}`, className: 'bg-agree-dim text-agree' };
  }
  if (store.webhookUrl) return { Icon: CircleDashed, text: 'Falta testar a conexão', className: 'bg-value-dim text-ink' };
  return { Icon: CircleDashed, text: 'Não conectada', className: 'border border-border text-ink-muted' };
}

function masked(key: string): string {
  return `${key.slice(0, 10)}${'•'.repeat(Math.max(0, key.length - 14))}${key.slice(-4)}`;
}

function TimelineStep({ number, title, last = false, children }: { number: number; title: string; last?: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-lg">
      <div className="flex flex-col items-center">
        <span className="flex h-avatar-sm w-avatar-sm shrink-0 items-center justify-center rounded-pill bg-ink font-semibold text-caption text-surface">
          {number}
        </span>
        {last ? null : <span className="mt-sm w-px flex-1 bg-border" aria-hidden />}
      </div>
      <div className={`flex min-w-zero flex-1 flex-col gap-md ${last ? '' : 'pb-xxl'}`}>
        <h3 className="font-display font-semibold text-subtitle text-ink">{title}</h3>
        {children}
      </div>
    </li>
  );
}

function NodeDetail({ does, edit, children }: { does: string; edit: boolean; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-lg">
      <p className="text-ink">
        <span className="font-semibold">O que faz: </span>
        <span className="text-ink-muted">{does}</span>
      </p>
      <div className="flex min-w-zero flex-col gap-sm border-t border-border pt-lg">
        <span className="font-semibold text-ink">O que editar</span>
        {edit ? children : <p className="text-caption text-ink-muted">Nada. Este bloco já vem pronto no modelo.</p>}
      </div>
    </div>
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
  const [node, setNode] = useState<FlowNodeId>('resgate');
  const [urlCopied, setUrlCopied] = useState(false);
  const templateUrl = `${window.location.origin}${TEMPLATE_PATH}`;

  const copyTemplateUrl = async () => {
    await navigator.clipboard.writeText(templateUrl);
    setUrlCopied(true);
    setTimeout(() => setUrlCopied(false), COPIED_MS);
  };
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
    <section className="flex flex-col gap-xl">
      <div className="flex flex-col gap-md md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-zero flex-col gap-xs md:flex-1">
          <h2 className="font-display font-bold text-title text-ink">Loja virtual</h2>
          <p className="text-ink-muted">Conecte uma vez e o código de cada resgate nasce na sua loja.</p>
          <p className="flex items-start gap-sm text-caption text-ink-muted">
            <UserCog size={icon.size.sm} strokeWidth={icon.strokeWidth} className="mt-xs shrink-0" aria-hidden />
            A conexão pede alguém com um pouco de familiaridade com tecnologia, ou disposto a seguir o passo a passo com calma, e é feita uma vez só. Depois, é só criar os cupons aqui no painel, em Novo cupom, escolhendo "Minha loja virtual gera", sem mexer no N8N.
          </p>
        </div>
        <span className={`inline-flex w-max shrink-0 items-center gap-xs rounded-pill px-md py-xs font-semibold text-caption ${status.className}`}>
          <status.Icon size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
          {status.text}
        </span>
      </div>

      <StoreIntro />

      <ol className="flex flex-col">
        <TimelineStep number={1} title="Importe o modelo no seu N8N">
          <p className="text-caption text-ink-muted">É igual na nuvem do N8N e num servidor seu.</p>
          <ol className="flex list-decimal flex-col gap-sm pl-lg text-ink">
            <li>Abra o seu N8N e entre na sua conta.</li>
            <li>
              Em <span className="font-semibold">Overview</span>, clique em <span className="font-semibold">Create workflow</span>.
              Um fluxo vazio abre.
            </li>
            <li>
              No menu{' '}
              <span className="inline-flex h-avatar-sm w-avatar-sm items-center justify-center rounded-pill bg-surface-alt align-middle">
                <Ellipsis size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-label="três pontos" />
              </span>{' '}
              ao lado do nome do fluxo, no topo, escolha{' '}
              <span className="font-semibold">Import</span> e depois uma das opções:
              <div className="mt-sm flex flex-col gap-sm rounded-control bg-surface p-md shadow-card">
                <div className="flex flex-wrap items-center gap-md">
                  <span className="font-semibold text-caption">From file</span>
                  <a
                    href={TEMPLATE_PATH}
                    download={TEMPLATE_FILE}
                    className="inline-flex h-control items-center gap-sm rounded-pill bg-primary px-xl font-semibold text-surface hover:bg-primary-press focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Download size={icon.size.md} strokeWidth={icon.strokeWidth} aria-hidden />
                    Baixar modelo do N8N
                  </a>
                  <span className="text-caption text-ink-muted">e escolha o arquivo baixado</span>
                </div>
                <div className="flex flex-col gap-xs border-t border-border pt-sm">
                  <span className="font-semibold text-caption">From URL, sem baixar nada: cole este endereço</span>
                  <div className="flex items-center gap-xs rounded-control bg-surface-alt pl-md">
                    <code className="min-w-zero flex-1 truncate font-mono text-caption text-ink">{templateUrl}</code>
                    <IconButton
                      Icon={urlCopied ? Check : Copy}
                      label={urlCopied ? 'Endereço copiado' : 'Copiar o endereço do modelo'}
                      onClick={() => void copyTemplateUrl()}
                    />
                  </div>
                </div>
              </div>
            </li>
            <li>
              O fluxo aparece com 4 blocos e 2 notas de ajuda. Salve com <span className="font-semibold">Ctrl + S</span>.
            </li>
          </ol>
        </TimelineStep>

        <TimelineStep number={2} title="Configure o fluxo">
          <p className="text-caption text-ink-muted">Clique em cada bloco. Só os marcados com "Editar" precisam de você.</p>
          <FlowDiagram selected={node} onSelect={setNode} />
          <div className="flex flex-col gap-md rounded-card bg-surface p-lg shadow-card">
            {node === 'resgate' ? (
              <NodeDetail does="Recebe o pedido da APROV a cada resgate e só aceita se a chave bater." edit>
                <ol className="flex list-decimal flex-col gap-xs pl-lg text-caption text-ink">
                  <li>Abra o bloco com dois cliques. Authentication já vem como Header Auth.</li>
                  <li>Em Credential for Header Auth, escolha Create new credential.</li>
                  <li>
                    Em Name, coloque <code className="font-mono">{store.keyHeader}</code>; em Value, cole a chave abaixo. Salve a
                    credencial.
                  </li>
                </ol>
                <div className="flex flex-col gap-xs">
                  <div className="flex items-center gap-xs rounded-control bg-surface-alt pl-md">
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
                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    <span className="text-caption text-ink-muted">Chave da APROV. Não compartilhe.</span>
                    <button
                      type="button"
                      onClick={() => setConfirming('key')}
                      disabled={busy !== null}
                      className="inline-flex items-center gap-xs font-semibold text-caption text-primary hover:text-primary-press disabled:opacity-50"
                    >
                      <RefreshCw size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
                      Gerar nova chave
                    </button>
                  </div>
                </div>
              </NodeDetail>
            ) : null}
            {node === 'gerar' ? (
              <NodeDetail
                does="Cria um código novo e único, só com letras e números, que toda loja aceita. Exemplo: APROV7KQ2M9AB."
                edit={false}
              />
            ) : null}
            {node === 'loja' ? (
              <NodeDetail does="Cadastra o código como cupom na sua loja, com o desconto, a validade e uso único." edit>
                <StoreGuide />
              </NodeDetail>
            ) : null}
            {node === 'responder' ? (
              <NodeDetail
                does="Devolve o código para a APROV, que mostra ao cliente no app. Se algum bloco antes falhar, o cliente fica com as moedas."
                edit={false}
              />
            ) : null}
          </div>
        </TimelineStep>

        <TimelineStep number={3} title="Conecte e teste" last>
          <ol className="flex list-decimal flex-col gap-sm pl-lg text-ink">
            <li>
              No N8N, clique em <span className="font-semibold">Publish</span>, no canto de cima. Sem publicar, o fluxo não recebe
              os resgates.
            </li>
            <li>
              Abra o bloco "Resgate na APROV", em <span className="font-semibold">Webhook URLs</span> escolha a aba{' '}
              <span className="font-semibold">Production URL</span> e copie o endereço (não use o Test URL).
            </li>
            <li>Cole aqui embaixo, salve e clique em Testar conexão. O teste cria um cupom de 1% na sua loja, que pode ser apagado depois.</li>
          </ol>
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
                label={busy === 'test' ? 'Testando...' : 'Testar conexão'}
                onClick={() => void test()}
                disabled={busy !== null || !store.webhookUrl || webhook.trim() !== store.webhookUrl}
              />
              <Button
                label={busy === 'save' ? 'Salvando...' : 'Salvar endereço'}
                type="submit"
                variant="outline"
                disabled={busy !== null || webhook.trim() === store.webhookUrl}
              />
              {store.webhookUrl ? (
                <Button label="Desconectar" variant="text" onClick={() => setConfirming('disconnect')} disabled={busy !== null} />
              ) : null}
            </div>
          </form>
        </TimelineStep>
      </ol>

      <details className="group rounded-card bg-surface shadow-card">
        <summary className="flex cursor-pointer list-none items-center gap-md p-lg">
          <span className="flex h-avatar-md w-avatar-md shrink-0 items-center justify-center rounded-pill bg-surface-alt text-ink">
            <FileCode size={icon.size.md} strokeWidth={icon.strokeWidth} aria-hidden />
          </span>
          <span className="flex min-w-zero flex-1 flex-col">
            <span className="font-display font-semibold text-subtitle text-ink">Detalhes técnicos</span>
            <span className="text-caption text-ink-muted">
              Para quem mexe no fluxo: o que a APROV envia a cada resgate, o que espera de volta e as regras.
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-xs font-semibold text-caption text-primary">
            <span className="group-open:hidden">Ver</span>
            <span className="hidden group-open:inline">Fechar</span>
            <ChevronDown
              size={icon.size.md}
              strokeWidth={icon.strokeWidth}
              className="transition-transform group-open:rotate-180"
              aria-hidden
            />
          </span>
        </summary>
        <div className="grid gap-lg border-t border-border p-lg lg:grid-cols-2">
          <div className="flex min-w-zero flex-col gap-xs">
            <span className="font-semibold text-caption text-ink">O que a APROV envia (POST, a cada resgate)</span>
            <pre className="overflow-x-auto rounded-control bg-surface-alt p-md font-mono text-micro text-ink">{REQUEST_EXAMPLE}</pre>
          </div>
          <div className="flex min-w-zero flex-col gap-md">
            <div className="flex flex-col gap-xs">
              <span className="font-semibold text-caption text-ink">O que o N8N responde</span>
              <pre className="overflow-x-auto rounded-control bg-surface-alt p-md font-mono text-micro text-ink">{RESPONSE_EXAMPLE}</pre>
            </div>
            <ul className="flex list-disc flex-col gap-xs pl-lg text-caption text-ink-muted">
              <li>A chave vai no cabeçalho {store.keyHeader}.</li>
              <li>O código tem de 3 a 60 letras, números, hífen ou sublinhado.</li>
              <li>A resposta precisa chegar em até 8 segundos.</li>
              <li>Se o N8N falhar, demorar ou responder outra coisa, o resgate não acontece e o cliente fica com as moedas.</li>
              <li>O teste do painel manda o mesmo formato, com test: true.</li>
              <li>A APROV não envia nome, e-mail nem CPF do cliente.</li>
            </ul>
          </div>
        </div>
      </details>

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

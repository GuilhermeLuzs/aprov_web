import { useState, type ReactNode } from 'react';
import { Check, Copy, ExternalLink, TriangleAlert } from 'lucide-react';
import { Tabs } from '../../../components';
import { icon } from '../../../theme';
import { STORE_GUIDES, type StoreGuideField, type StoreGuideId } from './storeGuides';

const COPIED_MS = 2000;

function CopyBlock({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), COPIED_MS);
  };

  return (
    <div className="flex flex-col gap-xs">
      <div className="flex items-center justify-between gap-sm">
        <span className="font-semibold text-caption text-ink">{label}</span>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center gap-xs font-semibold text-caption text-primary hover:text-primary-press"
        >
          {copied ? (
            <Check size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
          ) : (
            <Copy size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
          )}
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      <pre className="overflow-x-auto rounded-control bg-surface-alt p-md font-mono text-micro whitespace-pre-wrap break-all text-ink">
        {text}
      </pre>
    </div>
  );
}

function Fields({ fields }: { fields: StoreGuideField[] }) {
  return (
    <dl className="flex flex-col gap-sm">
      {fields.map((field) => (
        <div key={field.label} className="flex flex-col gap-xs sm:flex-row sm:gap-md">
          <dt className="shrink-0 font-semibold text-caption text-ink sm:w-1/4">{field.label}</dt>
          <dd className="min-w-zero font-mono text-caption break-all text-ink-muted">{field.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-sm border-l-2 border-primary-dim pl-md">
      <h4 className="font-semibold text-ink">
        <span className="text-primary">{number}.</span> {title}
      </h4>
      <div className="flex flex-col gap-sm">{children}</div>
    </section>
  );
}

export function StoreGuide() {
  const [store, setStore] = useState<StoreGuideId>('nuvemshop');
  const guide = STORE_GUIDES.find((item) => item.id === store) ?? STORE_GUIDES[0];
  let step = 0;

  return (
    <div className="flex min-w-zero flex-col gap-md">

      <div className="flex flex-col gap-xs">
        <span className="font-semibold text-caption text-ink">Qual é a sua loja?</span>
        <Tabs
          label="Plataforma da loja virtual"
          tabs={STORE_GUIDES.map((item) => ({ key: item.id, label: item.name }))}
          value={store}
          onChange={setStore}
          size="sm"
        />
        <span className="text-caption text-ink-muted">
          {guide.kind}. Tudo segue a documentação oficial da plataforma. Em outra loja a lógica é a mesma: pegar uma credencial,
          criar o cupom pela API e devolver o código.
        </span>
      </div>

      <div className="flex flex-col gap-lg">
        <Step number={++step} title={`Pegue a credencial ${guide.inStore}`}>
          <ol className="flex list-decimal flex-col gap-xs pl-lg text-caption text-ink">
            {guide.credential.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </Step>

        {guide.extraStep ? (
          <Step number={++step} title={guide.extraStep.title}>
            <Fields fields={guide.extraStep.fields} />
            <p className="text-caption text-ink-muted">{guide.extraStep.body}</p>
          </Step>
        ) : null}

        <Step number={++step} title='No nó "Criar cupom na loja"'>
          <Fields fields={guide.fields} />
          <CopyBlock label='Corpo (campo JSON, em modo "Expression")' text={guide.body} />
        </Step>

        {guide.checkErrors ? (
          <Step number={++step} title={guide.checkErrors.title}>
            <CopyBlock label="Código do nó" text={guide.checkErrors.code} />
          </Step>
        ) : null}
      </div>

      <div className="flex items-start gap-sm rounded-control bg-value-dim px-md py-sm text-caption text-ink">
        <TriangleAlert size={icon.size.sm} strokeWidth={icon.strokeWidth} className="mt-xs shrink-0 text-value-deep" aria-hidden />
        <div className="flex flex-col gap-xs">
          <span className="font-semibold">Atenção {guide.inStore}</span>
          <ul className="flex list-disc flex-col gap-xs pl-lg">
            {guide.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-md border-t border-border pt-md">
        <span className="font-semibold text-caption text-ink">Documentação oficial:</span>
        {guide.links.map((link) => (
          <a
            key={link.url}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-xs font-semibold text-caption text-primary hover:text-primary-press"
          >
            {link.label}
            <ExternalLink size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
          </a>
        ))}
      </div>
    </div>
  );
}

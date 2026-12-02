import { Cloud, Info, Server, Smartphone, Store, Ticket, Workflow, type LucideIcon } from 'lucide-react';
import { icon } from '../../../theme';
import { Journey, type JourneyStep } from './Journey';

const JOURNEY: JourneyStep[] = [
  { Icon: Smartphone, title: 'Cliente resgata', text: 'Troca as moedas por um cupom no app da APROV.' },
  { Icon: Workflow, title: 'A APROV avisa o seu N8N', text: 'Manda o desconto e a validade do cupom.' },
  { Icon: Store, title: 'O N8N cria o cupom na loja', text: 'Cadastra um código novo, de uso único.' },
  { Icon: Ticket, title: 'Cliente recebe o código', text: 'Vê no app e usa no checkout da sua loja.' },
];

const QUESTIONS = [
  {
    title: 'Para que serve?',
    text: 'Para quem vende numa loja virtual (Nuvemshop, Shopify, WooCommerce). Cada resgate gera um código novo direto na sua loja.',
  },
  {
    title: 'O que é o N8N?',
    text: 'Um programa de automação que liga sistemas sem programar. Ele faz a ponte entre a APROV e a sua loja, que nem se conhecem.',
  },
  {
    title: 'Por que é mais prático?',
    text: 'Os códigos nascem sozinhos a cada resgate: nunca acabam, não precisam de planilha e já chegam de uso único. Com a lista, você cria, cola e repõe à mão.',
  },
];

const HOSTING: { Icon: LucideIcon; title: string; good: string; cost: string }[] = [
  {
    Icon: Cloud,
    title: 'Na nuvem do N8N (n8n.io)',
    good: 'Pronto em minutos, sem servidor: atualização, segurança e endereço com HTTPS ficam por conta deles.',
    cost: 'Plano pago por mês, com período de teste grátis.',
  },
  {
    Icon: Server,
    title: 'Num servidor seu',
    good: 'O N8N é gratuito e os dados ficam com você.',
    cost: 'Paga o servidor e precisa de alguém para instalar, manter o HTTPS, atualizar e fazer backup.',
  },
];

export function StoreIntro() {
  return (
    <section className="flex flex-col gap-xl border-b border-border pb-xl">
      <Journey steps={JOURNEY} label="Caminho do cupom gerado pela loja" />
      <div className="grid gap-lg md:grid-cols-3">
        {QUESTIONS.map((item) => (
          <div key={item.title} className="flex flex-col gap-xs">
            <h3 className="font-display font-semibold text-ink">{item.title}</h3>
            <p className="text-caption text-ink-muted">{item.text}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-md">
        <h3 className="font-display font-semibold text-ink">Onde rodar o N8N</h3>
        <div className="grid gap-md md:grid-cols-2">
          {HOSTING.map((option) => (
            <div key={option.title} className="flex gap-md rounded-card bg-surface p-lg shadow-card">
              <span className="flex h-avatar-md w-avatar-md shrink-0 items-center justify-center rounded-pill bg-surface-alt text-ink">
                <option.Icon size={icon.size.md} strokeWidth={icon.strokeWidth} aria-hidden />
              </span>
              <div className="flex flex-col gap-xs">
                <span className="font-semibold text-ink">{option.title}</span>
                <span className="text-caption text-ink">{option.good}</span>
                <span className="text-caption text-ink-muted">{option.cost}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-start gap-sm rounded-control bg-surface-alt px-md py-sm text-caption text-ink">
        <Info size={icon.size.sm} strokeWidth={icon.strokeWidth} className="mt-xs shrink-0 text-ink-muted" aria-hidden />
        <div className="flex flex-col gap-xs">
          <span className="font-semibold">Funciona com desconto em % ou em reais, sobre o pedido todo.</span>
          <span>
            É o tipo de desconto que toda loja cria do mesmo jeito. O cupom gerado não fica preso a um produto ou categoria. Para
            desconto num produto específico, item grátis ou frete grátis, crie um cupom com lista de códigos na aba Seus cupons e
            restrinja os códigos na própria loja.
          </span>
        </div>
      </div>
    </section>
  );
}

import { Braces, Reply, Store, Webhook, type LucideIcon } from 'lucide-react';
import { icon } from '../../../theme';

export type FlowNodeId = 'resgate' | 'gerar' | 'loja' | 'responder';

type FlowNode = { id: FlowNodeId; name: string; Icon: LucideIcon; edit: boolean };

const FLOW_NODES: FlowNode[] = [
  { id: 'resgate', name: 'Resgate na APROV', Icon: Webhook, edit: true },
  { id: 'gerar', name: 'Gerar código', Icon: Braces, edit: false },
  { id: 'loja', name: 'Criar cupom na loja', Icon: Store, edit: true },
  { id: 'responder', name: 'Responder para a APROV', Icon: Reply, edit: false },
];

function stationClass(edit: boolean, active: boolean): string {
  if (active) return 'border-primary bg-primary text-surface';
  if (edit) return 'border-primary bg-surface text-primary';
  return 'border-border bg-surface-alt text-ink-muted';
}

type Props = { selected: FlowNodeId; onSelect: (id: FlowNodeId) => void };

export function FlowDiagram({ selected, onSelect }: Props) {
  return (
    <div className="flex flex-col">
      <div role="group" aria-label="Blocos do fluxo do N8N" className="grid gap-sm md:grid-cols-4 md:gap-zero">
        {FLOW_NODES.map((node, index) => {
          const active = node.id === selected;
          return (
            <button
              key={node.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(node.id)}
              className="group flex items-center gap-md rounded-control p-sm text-left md:flex-col md:items-stretch md:gap-sm md:p-zero md:text-center"
            >
              <span className="flex items-center md:w-full">
                <span className={`hidden h-px flex-1 bg-border md:block ${index === 0 ? 'invisible' : ''}`} aria-hidden />
                <span
                  className={`flex h-avatar-md w-avatar-md shrink-0 items-center justify-center rounded-pill border-2 transition-colors ${stationClass(node.edit, active)} group-hover:shadow-card`}
                >
                  <node.Icon size={icon.size.md} strokeWidth={icon.strokeWidth} aria-hidden />
                </span>
                <span
                  className={`hidden h-px flex-1 bg-border md:block ${index === FLOW_NODES.length - 1 ? 'invisible' : ''}`}
                  aria-hidden
                />
              </span>
              <span className="flex flex-col gap-xs md:items-center md:px-sm">
                <span className={`font-semibold text-caption ${active ? 'text-primary' : 'text-ink'}`}>{node.name}</span>
                <span className={`text-micro ${node.edit ? 'font-semibold text-primary' : 'text-ink-faint'}`}>
                  {node.edit ? 'Editar' : 'Não mexa'}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

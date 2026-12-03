import { useSearchParams } from 'react-router';
import { LoadingNotice, Tabs } from '../../../components';
import { useQueues, useQueuesQuery } from '../../../store/queues';
import { useCurrentAccount } from '../../../store/session';
import { buildCases } from '../../../utils/queues';
import { ReportQueue } from './ReportQueue';
import { FlaggedAccountsQueue } from './FlaggedAccountsQueue';
import { TicketQueue } from './TicketQueue';

type Queue = 'denuncias' | 'suporte' | 'marcas';

const QUEUES: Queue[] = ['denuncias', 'suporte', 'marcas'];

export default function QueuesScreen() {
  const me = useCurrentAccount()?.id ?? '';
  const queuesQuery = useQueuesQuery();
  const { reports, resolutions, assignments, tickets, flaggedAccounts } = useQueues();
  const [params, setParams] = useSearchParams();
  const queue: Queue = QUEUES.find((candidate) => candidate === params.get('fila')) ?? 'denuncias';

  const pendingReports = buildCases(reports, resolutions, assignments).filter((c) => c.pending).length;
  const openTickets = tickets.filter((t) => t.status === 'open').length;

  if (queuesQuery.isPending) {
    return (
      <div className="px-lg py-xl lg:px-xxl">
        <LoadingNotice text="Carregando as filas..." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-xl px-lg py-xl lg:px-xxl">
      <div className="flex flex-col gap-xs">
        <h1 className="font-display font-bold text-display text-ink">Filas</h1>
        <p className="text-ink-muted">
          Denúncias, pedidos de suporte e contas com muitas marcas esperando a administração. Os mais antigos aparecem
          primeiro e ficam marcados como atrasados depois de 48 horas.
        </p>
      </div>

      <Tabs
        label="Fila"
        value={queue}
        onChange={(next) => setParams(next === 'denuncias' ? {} : { fila: next })}
        tabs={[
          { key: 'denuncias', label: `Denúncias · ${pendingReports}` },
          { key: 'suporte', label: `Suporte · ${openTickets}` },
          { key: 'marcas', label: `Contas com marcas · ${flaggedAccounts.length}` },
        ]}
      />

      {queue === 'denuncias' ? <ReportQueue me={me} /> : null}
      {queue === 'suporte' ? <TicketQueue me={me} /> : null}
      {queue === 'marcas' ? <FlaggedAccountsQueue /> : null}
    </div>
  );
}

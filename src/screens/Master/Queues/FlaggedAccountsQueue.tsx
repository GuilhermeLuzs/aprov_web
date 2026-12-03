import { Link } from 'react-router';
import { ShieldAlert } from 'lucide-react';
import { EmptyNotice } from '../../../components';
import { useQueues } from '../../../store/queues';
import { icon } from '../../../theme';
import { ACCOUNT_PATH } from '../../../utils/accountSearch';
import { formatDateTime } from '../../../utils/format';

export function FlaggedAccountsQueue() {
  const { flaggedAccounts } = useQueues();

  if (flaggedAccounts.length === 0) {
    return (
      <EmptyNotice
        mood="neutral"
        title="Nenhuma conta para revisar"
        text="Clientes com 5 marcas ativas aparecem aqui. Cada denúncia procedente vira uma marca, que vence em 90 dias."
      />
    );
  }

  return (
    <section className="flex flex-col gap-md">
      <p className="text-ink-muted">
        Clientes com 5 marcas ativas. Abra a conta, veja as avaliações e comentários removidos e decida se suspende.
      </p>
      <ul className="flex flex-col gap-sm">
        {flaggedAccounts.map((account) => (
          <li key={account.id}>
            <Link
              to={`${ACCOUNT_PATH.customer}/${account.id}`}
              className="flex items-center gap-md rounded-card border border-border bg-surface p-lg transition-colors hover:bg-surface-alt"
            >
              <ShieldAlert size={icon.size.md} strokeWidth={icon.strokeWidth} className="shrink-0 text-disagree" aria-hidden />
              <div className="flex min-w-zero flex-1 flex-col">
                <span className="truncate font-semibold text-ink sensitive">{account.name}</span>
                <span className="truncate text-caption text-ink-muted">@{account.username}</span>
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <span className="font-semibold text-disagree">{account.strikes} marcas</span>
                {account.lastStrikeAt ? (
                  <span className="text-caption text-ink-muted">última em {formatDateTime(account.lastStrikeAt)}</span>
                ) : null}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

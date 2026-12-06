import { useState, type SubmitEvent } from 'react';
import { MailCheck } from 'lucide-react';
import { ApiError, apiForgotPassword } from '../../../api';
import { Button, FormCard, TextField } from '../../../components';
import { icon } from '../../../theme';
import { isValidEmail } from '../../../utils/validation';

export default function PasswordRecoveryScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!isValidEmail(email)) {
      setError('Informe um e-mail válido.');
      return;
    }
    setSending(true);
    try {
      await apiForgotPassword(email.trim());
      setSentTo(email.trim());
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Algo deu errado. Tente de novo.');
    } finally {
      setSending(false);
    }
  };

  if (sentTo) {
    return (
      <FormCard title="Confira o seu e-mail" description={`Se houver uma conta da APROV com ${sentTo}, enviamos um link para criar uma senha nova. Ele vale por 60 minutos.`}>
        <p className="flex items-start gap-sm rounded-control bg-surface-alt p-md text-ink-muted">
          <MailCheck size={icon.size.md} strokeWidth={icon.strokeWidth} className="mt-xs shrink-0" aria-hidden />
          Não chegou? Veja a caixa de spam ou peça de novo daqui a um minuto.
        </p>
        <Button label="Voltar para o login" to="/login" variant="outline" fullWidth />
      </FormCard>
    );
  }

  return (
    <FormCard title="Recuperar senha" description="Informe o e-mail da sua conta. Enviamos um link para você criar uma senha nova.">
      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-lg" noValidate>
        <TextField
          label="E-mail"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="voce@empresa.com"
          value={email}
          onChange={(value) => {
            setEmail(value);
            setError(null);
          }}
          error={error ?? undefined}
        />
        <Button label={sending ? 'Enviando...' : 'Enviar link'} type="submit" disabled={email.trim() === '' || sending} fullWidth />
      </form>
      <Button label="Voltar para o login" to="/login" variant="text" fullWidth />
    </FormCard>
  );
}

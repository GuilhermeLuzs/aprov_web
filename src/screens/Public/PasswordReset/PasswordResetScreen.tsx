import { useState, type SubmitEvent } from 'react';
import { CircleCheck } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { ApiError, apiResetPassword, type ResetAudience } from '../../../api';
import { Button, FormCard, MauricioMascot, PasswordRulesList, TextField } from '../../../components';
import { icon } from '../../../theme';
import { isValidPassword } from '../../../utils/validation';

type Errors = { password?: string; confirmation?: string };

export default function PasswordResetScreen() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const email = params.get('email') ?? '';

  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [linkError, setLinkError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [doneFor, setDoneFor] = useState<ResetAudience | null>(null);

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    const found: Errors = {};
    if (!isValidPassword(password)) found.password = 'A senha precisa ter 8 caracteres ou mais, com letra e número.';
    if (confirmation !== password) found.confirmation = 'As senhas não são iguais.';
    setErrors(found);
    if (found.password || found.confirmation) return;

    setSending(true);
    try {
      setDoneFor(await apiResetPassword({ token, email, password }));
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors.password) {
        setErrors({ password: caught.errors.password[0] });
      } else {
        setLinkError(caught instanceof ApiError ? caught.message : 'Algo deu errado. Tente de novo.');
      }
    } finally {
      setSending(false);
    }
  };

  if (!token || !email) {
    return (
      <FormCard title="Link incompleto" description="Abra o link do e-mail de novo ou peça um novo na tela de login.">
        <div className="flex justify-center">
          <MauricioMascot mood="confused" size="md" />
        </div>
        <Button label="Pedir um novo link" to="/recuperar-senha" variant="outline" fullWidth />
      </FormCard>
    );
  }

  if (doneFor) {
    return (
      <FormCard title="Senha alterada">
        <p className="flex items-start gap-sm rounded-control bg-agree-dim p-md text-agree">
          <CircleCheck size={icon.size.md} strokeWidth={icon.strokeWidth} className="mt-xs shrink-0" aria-hidden />
          {doneFor === 'app' ? 'Pronto. Abra o app da APROV e entre com a senha nova.' : 'Pronto. Entre no painel com a senha nova.'}
        </p>
        {doneFor === 'panel' ? <Button label="Entrar" to="/login" fullWidth /> : null}
      </FormCard>
    );
  }

  return (
    <FormCard title="Criar senha nova" description={`Para a conta ${email}.`}>
      {linkError ? (
        <div className="flex flex-col gap-md">
          <p className="rounded-control bg-disagree-dim p-md text-disagree">{linkError}</p>
          <Button label="Pedir um novo link" to="/recuperar-senha" variant="outline" fullWidth />
        </div>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-lg" noValidate>
          <TextField
            label="Senha nova"
            type="password"
            autoComplete="new-password"
            revealable
            value={password}
            onChange={(value) => {
              setPassword(value);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
            error={errors.password}
          />
          <TextField
            label="Repita a senha nova"
            type="password"
            autoComplete="new-password"
            revealable
            value={confirmation}
            onChange={(value) => {
              setConfirmation(value);
              setErrors((current) => ({ ...current, confirmation: undefined }));
            }}
            error={errors.confirmation}
          />
          <PasswordRulesList password={password} />
          <Button label={sending ? 'Salvando...' : 'Salvar senha nova'} type="submit" disabled={password === '' || sending} fullWidth />
        </form>
      )}
    </FormCard>
  );
}

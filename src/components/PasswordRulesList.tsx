import { Check } from 'lucide-react';
import { icon } from '../theme';
import { passwordRules } from '../utils/validation';

const RULES: { key: keyof ReturnType<typeof passwordRules>; label: string }[] = [
  { key: 'length', label: '8 ou mais caracteres' },
  { key: 'letter', label: 'Pelo menos uma letra' },
  { key: 'number', label: 'Pelo menos um número' },
];

type Props = {
  password: string;
  className?: string;
};

export function PasswordRulesList({ password, className = '' }: Props) {
  const met = passwordRules(password);

  return (
    <ul className={`flex flex-col gap-xs ${className}`} aria-label="Regras da senha">
      {RULES.map((rule) => (
        <li key={rule.key} className={`flex items-center gap-sm text-caption ${met[rule.key] ? 'text-agree' : 'text-ink-muted'}`}>
          <Check size={icon.size.sm} strokeWidth={icon.strokeWidth} aria-hidden />
          {rule.label}
        </li>
      ))}
    </ul>
  );
}

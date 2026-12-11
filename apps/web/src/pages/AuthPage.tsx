import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Button, FieldError, Form, Input, Label, TextField } from '@heroui/react';
import { AuthLayout, SocialSignIn } from '@/ui/blocks/auth-layout/component';
import { AuthLegalLinks } from '@/components/PublicSiteChrome';
import { ThemeToggle } from '@/components/ThemeToggle';

export interface AuthField {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password';
  autoComplete?: string;
  testId: string;
}

interface Props {
  title: string;
  subtitle?: ReactNode;
  fields: AuthField[];
  submitLabel: string;
  submittingLabel: string;
  formTestId: string;
  submitTestId: string;
  googleTestId: string;
  /** Returns field errors by name; an empty object means valid. */
  validate: (values: Record<string, string>) => Record<string, string>;
  onSubmit: (values: Record<string, string>) => Promise<string | null>;
  onGoogle?: () => Promise<string | null>;
  footer: ReactNode;
}

function LanguageButton() {
  const { i18n, t } = useTranslation();
  const vi = i18n.language?.toLowerCase().startsWith('vi');
  return (
    <Button size="sm" variant="ghost" onPress={() => void i18n.changeLanguage(vi ? 'en' : 'vi')}>
      {vi ? t('language.en') : t('language.vi')}
    </Button>
  );
}

/**
 * Sign in and sign up, on the kit's AuthLayout: brand top left, language and
 * theme top right, the form in a centred card, Google above it, legal links
 * at the bottom.
 */
export function AuthPage({
  title, subtitle, fields, submitLabel, submittingLabel, formTestId, submitTestId, googleTestId, validate, onSubmit, onGoogle, footer,
}: Props) {
  const { t } = useTranslation('auth');
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map(field => [field.name, ''])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const nextErrors = validate(values);
    setErrors(nextErrors);
    const firstInvalid = fields.find(field => nextErrors[field.name]);
    if (firstInvalid) {
      requestAnimationFrame(() => inputs.current[firstInvalid.name]?.focus());
      return;
    }
    setSubmitting(true);
    const failure = await onSubmit(values);
    if (failure) setError(failure);
    setSubmitting(false);
  };

  const handleGoogle = async () => {
    if (!onGoogle) return;
    setError('');
    setGoogleSubmitting(true);
    const failure = await onGoogle();
    if (failure) {
      setError(failure);
      setGoogleSubmitting(false);
    }
  };

  return (
    <AuthLayout
      brand={(
        <>
          <img src="/favicon.svg" alt="" width="28" height="28" className="size-7 rounded-lg" aria-hidden="true" />
          {t('app_title', { defaultValue: 'Mindoist' })}
        </>
      )}
      title={title}
      subtitle={subtitle}
      corner={(
        <div className="flex items-center gap-1">
          <LanguageButton />
          <ThemeToggle />
        </div>
      )}
      footer={<span className="flex flex-col items-center gap-4">{footer}<AuthLegalLinks /></span>}
    >
      {error && (
        <Alert status="danger" ref={errorRef} tabIndex={-1} role="alert" id="auth-error">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {onGoogle && (
        <SocialSignIn
          providers={[{
            id: 'google',
            label: googleSubmitting ? t('connecting_google') : t('continue_with_google'),
            isPending: googleSubmitting,
            attributes: { 'data-testid': googleTestId },
          }]}
          onSelect={() => { void handleGoogle(); }}
          dividerText={t('or')}
        />
      )}
      <Form validationBehavior="aria" onSubmit={handleSubmit} className="flex flex-col gap-4" data-testid={formTestId}>
        {fields.map(field => (
          <TextField
            key={field.name}
            name={field.name}
            type={field.type ?? 'text'}
            autoComplete={field.autoComplete}
            value={values[field.name]}
            onChange={value => {
              setValues(current => ({ ...current, [field.name]: value }));
              setErrors(current => ({ ...current, [field.name]: '' }));
            }}
            isInvalid={Boolean(errors[field.name])}
            fullWidth
          >
            <Label>{field.label}</Label>
            <Input ref={node => { inputs.current[field.name] = node; }} data-testid={field.testId} className="min-h-11" />
            <FieldError id={`${field.testId}-error`}>{errors[field.name]}</FieldError>
          </TextField>
        ))}
        <Button type="submit" size="lg" fullWidth isPending={submitting} isDisabled={submitting} data-testid={submitTestId}>
          {submitting ? submittingLabel : submitLabel}
        </Button>
      </Form>
    </AuthLayout>
  );
}

export function AuthSwitchLink({ prompt, label, onPress }: { prompt: string; label: string; onPress: () => void }) {
  return (
    <span>
      {prompt}{' '}
      <Button variant="ghost" size="sm" className="h-auto min-w-0 px-1 font-medium text-accent" onPress={onPress}>{label}</Button>
    </span>
  );
}

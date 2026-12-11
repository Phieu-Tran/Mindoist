import { useTranslation } from 'react-i18next';
import { AuthPage, AuthSwitchLink } from './AuthPage';

interface Props {
  onLogin: (data: { email: string; password: string }) => Promise<string | null>;
  onGoogleLogin?: () => Promise<string | null>;
  onSwitchToRegister: () => void;
}

export function Login({ onLogin, onGoogleLogin, onSwitchToRegister }: Props) {
  const { t } = useTranslation('auth');
  return (
    <AuthPage
      title={t('login')}
      subtitle={t('brand_tagline')}
      fields={[
        { name: 'email', label: t('email'), type: 'email', autoComplete: 'email', testId: 'login-email' },
        { name: 'password', label: t('password'), type: 'password', autoComplete: 'current-password', testId: 'login-password' },
      ]}
      submitLabel={t('login')}
      submittingLabel={t('logging_in', { defaultValue: 'Logging in...' })}
      formTestId="login-form"
      submitTestId="login-submit"
      googleTestId="login-google"
      validate={values => {
        const errors: Record<string, string> = {};
        if (!values.email.trim()) errors.email = t('error_required');
        else if (!/^\S+@\S+\.\S+$/.test(values.email)) errors.email = t('error_invalid_email');
        if (!values.password) errors.password = t('error_required');
        return errors;
      }}
      onSubmit={values => onLogin({ email: values.email, password: values.password })}
      onGoogle={onGoogleLogin}
      footer={<AuthSwitchLink prompt={t('no_account')} label={t('register')} onPress={onSwitchToRegister} />}
    />
  );
}

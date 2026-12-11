import { useTranslation } from 'react-i18next';
import { AuthPage, AuthSwitchLink } from './AuthPage';

interface Props {
  onRegister: (data: { email: string; password: string; name: string }) => Promise<string | null>;
  onGoogleLogin?: () => Promise<string | null>;
  onSwitchToLogin: () => void;
}

export function Register({ onRegister, onGoogleLogin, onSwitchToLogin }: Props) {
  const { t } = useTranslation('auth');
  return (
    <AuthPage
      title={t('register')}
      subtitle={t('register_tagline')}
      fields={[
        { name: 'name', label: t('name'), autoComplete: 'name', testId: 'register-name' },
        { name: 'email', label: t('email'), type: 'email', autoComplete: 'email', testId: 'register-email' },
        { name: 'password', label: t('password'), type: 'password', autoComplete: 'new-password', testId: 'register-password' },
        { name: 'confirmPassword', label: t('confirm_password'), type: 'password', autoComplete: 'new-password', testId: 'register-confirm' },
      ]}
      submitLabel={t('register')}
      submittingLabel={t('creating_account', { defaultValue: 'Creating account...' })}
      formTestId="register-form"
      submitTestId="register-submit"
      googleTestId="register-google"
      validate={values => {
        const errors: Record<string, string> = {};
        if (!values.name.trim()) errors.name = t('error_required');
        if (!values.email.trim()) errors.email = t('error_required');
        if (values.password.length < 6) errors.password = t('error_min_password');
        if (values.password !== values.confirmPassword) errors.confirmPassword = t('error_password_mismatch');
        return errors;
      }}
      onSubmit={values => onRegister({ email: values.email, password: values.password, name: values.name })}
      onGoogle={onGoogleLogin}
      footer={<AuthSwitchLink prompt={t('has_account')} label={t('login')} onPress={onSwitchToLogin} />}
    />
  );
}

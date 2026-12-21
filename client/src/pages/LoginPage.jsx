// /login - landing hero + login form for students and admins.
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/Button.jsx';
import FormField from '../components/FormField.jsx';
import { useAuth, HOME_BY_ROLE } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { validateLoginForm } from '../utils/validation.js';

export default function LoginPage() {
  usePageTitle('Log in');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    // 1. Client-side checks
    const found = validateLoginForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    // 2. Server check
    setSubmitting(true);
    try {
      const user = await login(form.email.trim(), form.password);
      // Go back to the page the user originally wanted, if it belongs to their role.
      const wanted = location.state?.from;
      const home = HOME_BY_ROLE[user.role];
      navigate(wanted && wanted.startsWith(home) ? wanted : home, { replace: true });
    } catch (error) {
      setErrors(error.fields ?? {});
      setFormError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Campus complaint & maintenance"
      titleLines={['Report it.', 'We fix it.']}
      subline="Broken projector, flickering lights or no Wi-Fi? Log a complaint in a minute and follow it until it is resolved."
    >
      <div className="auth-panel__head">
        <span className="eyebrow">Welcome back</span>
        <h2 className="auth-panel__title">Log in</h2>
      </div>

      <form className="form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert" role="alert">
            {formError}
          </div>
        )}

        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />

        <Button type="submit" block arrow disabled={submitting}>
          {submitting ? 'Logging in' : 'Log in'}
        </Button>
      </form>

      <p className="auth-panel__foot">
        New student?{' '}
        <Link to="/register" className="text-link">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}

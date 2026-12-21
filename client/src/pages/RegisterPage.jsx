// /register - students create their own account (admin accounts come only from the seed script).
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout.jsx';
import Button from '../components/Button.jsx';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { LIMITS, validateRegisterForm } from '../utils/validation.js';

const EMPTY_FORM = { fullName: '', email: '', password: '', confirmPassword: '' };

export default function RegisterPage() {
  usePageTitle('Create account');
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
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

    const found = validateRegisterForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword
      });
      navigate('/student', { replace: true });
    } catch (error) {
      setErrors(error.fields ?? {});
      setFormError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Student registration"
      titleLines={['Spot a problem?', 'Flag it fast.']}
      subline="Create a free student account to report facility issues and see every status update from the maintenance team."
    >
      <div className="auth-panel__head">
        <span className="eyebrow">New student</span>
        <h2 className="auth-panel__title">Create account</h2>
      </div>

      <form className="form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert" role="alert">
            {formError}
          </div>
        )}

        <FormField
          label="Full name"
          name="fullName"
          autoComplete="name"
          maxLength={LIMITS.fullName.max}
          value={form.fullName}
          onChange={handleChange}
          error={errors.fullName}
        />
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={LIMITS.email.max}
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint={`At least ${LIMITS.password.min} characters.`}
          maxLength={LIMITS.password.max}
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />
        <FormField
          label="Confirm password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          maxLength={LIMITS.password.max}
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />

        <Button type="submit" block arrow disabled={submitting}>
          {submitting ? 'Creating account' : 'Create account'}
        </Button>
      </form>

      <p className="auth-panel__foot">
        Already registered?{' '}
        <Link to="/login" className="text-link">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}

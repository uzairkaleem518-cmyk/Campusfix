// Client-side form checks. They mirror the server rules (server/src/validation.js) so users
// see mistakes instantly; the server still checks everything again.
// Each function returns an object of field -> message (empty object = valid).

export const LIMITS = {
  fullName: { min: 2, max: 60 },
  email: { max: 100 },
  password: { min: 8, max: 72 },
  title: { min: 5, max: 100 },
  location: { min: 2, max: 100 },
  description: { min: 10, max: 1000 },
  remark: { max: 500 }
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function checkLength(errors, field, value, label, { min, max }) {
  const text = (value || '').trim();
  if (!text) errors[field] = `${label} is required.`;
  else if (text.length < min) errors[field] = `${label} must be at least ${min} characters.`;
  else if (text.length > max) errors[field] = `${label} must be at most ${max} characters.`;
}

function checkEmail(errors, email) {
  const text = (email || '').trim();
  if (!text) errors.email = 'Email is required.';
  else if (text.length > LIMITS.email.max || !EMAIL_PATTERN.test(text)) {
    errors.email = 'Enter a valid email address.';
  }
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  checkEmail(errors, email);
  if (!password) errors.password = 'Password is required.';
  return errors;
}

export function validateRegisterForm({ fullName, email, password, confirmPassword }) {
  const errors = {};
  checkLength(errors, 'fullName', fullName, 'Full name', LIMITS.fullName);
  checkEmail(errors, email);

  if (!password) errors.password = 'Password is required.';
  else if (password.length < LIMITS.password.min) {
    errors.password = `Password must be at least ${LIMITS.password.min} characters.`;
  } else if (password.length > LIMITS.password.max) {
    errors.password = `Password must be at most ${LIMITS.password.max} characters.`;
  }

  if (!confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}

export function validateComplaintForm({ categoryId, title, location, description }) {
  const errors = {};
  if (!categoryId) errors.categoryId = 'Please choose a category.';
  checkLength(errors, 'title', title, 'Title', LIMITS.title);
  checkLength(errors, 'location', location, 'Location', LIMITS.location);
  checkLength(errors, 'description', description, 'Description', LIMITS.description);
  return errors;
}

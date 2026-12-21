// Server-side validation for every input the API accepts.
// Each validator returns either { value } (clean, trimmed data) or { errors } (field -> message).

export const STATUSES = ['Pending', 'In Progress', 'Resolved'];

// Status may only move forward. Skipping straight to Resolved is allowed; Resolved is final.
export const NEXT_STATUSES = {
  Pending: ['In Progress', 'Resolved'],
  'In Progress': ['Resolved'],
  Resolved: []
};

export const LIMITS = {
  fullName: { min: 2, max: 60 },
  email: { max: 100 },
  password: { min: 8, max: 72 }, // bcrypt only uses the first 72 bytes
  title: { min: 5, max: 100 },
  location: { min: 2, max: 100 },
  description: { min: 10, max: 1000 },
  remark: { max: 500 },
  search: { max: 100 }
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Returns a trimmed string, or '' for anything that is not a string (numbers, arrays, objects...).
function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Returns the raw string (passwords are never trimmed), or '' for non-strings.
function rawText(value) {
  return typeof value === 'string' ? value : '';
}

// Required text field with a minimum and maximum length.
function checkLength(errors, field, value, label, { min, max }) {
  if (!value) errors[field] = `${label} is required.`;
  else if (value.length < min) errors[field] = `${label} must be at least ${min} characters.`;
  else if (value.length > max) errors[field] = `${label} must be at most ${max} characters.`;
}

function result(errors, value) {
  return Object.keys(errors).length > 0 ? { errors } : { value };
}

// Accepts a positive whole number given as a number or a digit-only string; otherwise null.
export function parsePositiveInt(value) {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value;
  if (typeof value === 'string' && /^\d{1,9}$/.test(value.trim())) {
    const n = Number(value.trim());
    return n > 0 ? n : null;
  }
  return null;
}

// Student registration: full name, email, password, confirm password.
export function validateRegister(body = {}) {
  const errors = {};
  const fullName = text(body.fullName);
  const email = text(body.email).toLowerCase();
  const password = rawText(body.password);
  const confirmPassword = rawText(body.confirmPassword);

  checkLength(errors, 'fullName', fullName, 'Full name', LIMITS.fullName);

  if (!email) errors.email = 'Email is required.';
  else if (email.length > LIMITS.email.max || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) errors.password = 'Password is required.';
  else if (password.length < LIMITS.password.min) {
    errors.password = `Password must be at least ${LIMITS.password.min} characters.`;
  } else if (password.length > LIMITS.password.max) {
    errors.password = `Password must be at most ${LIMITS.password.max} characters.`;
  }

  if (!confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';

  return result(errors, { fullName, email, password });
}

// Login: email and password are required.
export function validateLogin(body = {}) {
  const errors = {};
  const email = text(body.email).toLowerCase();
  const password = rawText(body.password);

  if (!email) errors.email = 'Email is required.';
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';
  if (!password) errors.password = 'Password is required.';

  return result(errors, { email, password });
}

// New complaint: category, title, location, description.
export function validateComplaint(body = {}) {
  const errors = {};
  const categoryId = parsePositiveInt(body.categoryId);
  const title = text(body.title);
  const location = text(body.location);
  const description = text(body.description);

  if (!categoryId) errors.categoryId = 'Please choose a category.';
  checkLength(errors, 'title', title, 'Title', LIMITS.title);
  checkLength(errors, 'location', location, 'Location', LIMITS.location);
  checkLength(errors, 'description', description, 'Description', LIMITS.description);

  return result(errors, { categoryId, title, location, description });
}

// Admin status update: a valid status and an optional remark.
export function validateStatusUpdate(body = {}) {
  const errors = {};
  const status = text(body.status);
  let remark = null;

  if (!STATUSES.includes(status)) {
    errors.status = 'Choose a valid status: Pending, In Progress or Resolved.';
  }

  if (body.remark !== undefined && body.remark !== null) {
    if (typeof body.remark !== 'string') errors.remark = 'Remark must be text.';
    else {
      remark = body.remark.trim() || null;
      if (remark && remark.length > LIMITS.remark.max) {
        errors.remark = `Remark must be at most ${LIMITS.remark.max} characters.`;
      }
    }
  }

  return result(errors, { status, remark });
}

// Checks whether a complaint may move from its current status to the requested one.
// Returns an error message, or null when the change is allowed.
export function checkTransition(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return `This complaint is already "${currentStatus}".`;
  if (currentStatus === 'Resolved') return 'This complaint is already resolved and cannot be changed.';
  if (!NEXT_STATUSES[currentStatus].includes(nextStatus)) {
    return 'Status can only move forward: Pending → In Progress → Resolved.';
  }
  return null;
}

// Admin list filters: optional search text, category id and status.
export function validateComplaintFilters(query = {}) {
  const errors = {};
  const search = text(query.search);
  const categoryRaw = text(query.category);
  const status = text(query.status);
  let categoryId = null;

  if (search.length > LIMITS.search.max) {
    errors.search = `Search text must be at most ${LIMITS.search.max} characters.`;
  }
  if (categoryRaw) {
    categoryId = parsePositiveInt(categoryRaw);
    if (!categoryId) errors.category = 'Category filter must be a valid category id.';
  }
  if (status && !STATUSES.includes(status)) {
    errors.status = 'Status filter must be Pending, In Progress or Resolved.';
  }

  return result(errors, { search, categoryId, status: status || null });
}

// Sends a 400 response with one general message plus a message per invalid field.
export function sendValidationError(res, fields) {
  return res.status(400).json({ error: 'Please correct the highlighted fields.', fields });
}

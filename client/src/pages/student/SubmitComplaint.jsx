// /student/new - form to submit a new complaint.
// Checked in the browser first, then by the server; server messages appear under the fields.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';
import DataState from '../../components/DataState.jsx';
import FormField from '../../components/FormField.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { api } from '../../api.js';
import { useApi } from '../../hooks/useApi.js';
import { usePageTitle } from '../../hooks/usePageTitle.js';
import { LIMITS, validateComplaintForm } from '../../utils/validation.js';

const EMPTY_FORM = { categoryId: '', title: '', location: '', description: '' };

export default function SubmitComplaint() {
  usePageTitle('New complaint');
  const navigate = useNavigate();
  const categories = useApi('/categories');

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

    const found = validateComplaintForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError('Please correct the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const { complaint } = await api.post('/complaints', {
        categoryId: Number(form.categoryId),
        title: form.title.trim(),
        location: form.location.trim(),
        description: form.description.trim()
      });
      // Open "My complaints" with the new complaint highlighted.
      navigate('/student/complaints', { state: { createdId: complaint.id } });
    } catch (error) {
      setErrors(error.fields ?? {});
      setFormError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <>
      <header className="page-header">
        <div className="page-header__text">
          <span className="eyebrow">New complaint</span>
          <h1 className="page-title">Report a problem</h1>
          <p className="page-lead">
            Tell the maintenance team what is wrong and where. Clear details help them fix it
            faster.
          </p>
        </div>
      </header>

      <div className="split">
        <Card tag="Complaint details">
          <DataState loading={categories.loading} error={categories.error} onRetry={categories.reload} />

          {categories.data && (
            <form className="form" onSubmit={handleSubmit} noValidate>
              {formError && (
                <div className="alert" role="alert">
                  {formError}
                </div>
              )}

              <FormField
                as="select"
                label="Category"
                name="categoryId"
                value={form.categoryId}
                onChange={handleChange}
                error={errors.categoryId}
              >
                <option value="">Choose a category</option>
                {categories.data.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </FormField>

              <FormField
                label="Title"
                name="title"
                placeholder="e.g. Projector not turning on"
                hint="A short summary of the problem."
                maxLength={LIMITS.title.max}
                showCounter
                value={form.title}
                onChange={handleChange}
                error={errors.title}
              />

              <FormField
                label="Location"
                name="location"
                placeholder="e.g. Block A, Room 101"
                hint="Building, floor or room number."
                maxLength={LIMITS.location.max}
                value={form.location}
                onChange={handleChange}
                error={errors.location}
              />

              <FormField
                as="textarea"
                label="Description"
                name="description"
                placeholder="What is wrong, since when, and how it affects you."
                hint={`At least ${LIMITS.description.min} characters.`}
                maxLength={LIMITS.description.max}
                showCounter
                rows={6}
                value={form.description}
                onChange={handleChange}
                error={errors.description}
              />

              <div className="form__actions">
                <Button type="submit" arrow disabled={submitting}>
                  {submitting ? 'Submitting' : 'Submit complaint'}
                </Button>
                <Button to="/student" variant="outline">
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </Card>

        <Card tag="What happens next" tone="surface" as="aside">
          <ol className="steps">
            <li className="steps__item">
              <StatusBadge status="Pending" />
              <p>Your complaint is logged and waits for the maintenance team to review it.</p>
            </li>
            <li className="steps__item">
              <StatusBadge status="In Progress" />
              <p>Someone has been assigned and is working on the problem.</p>
            </li>
            <li className="steps__item">
              <StatusBadge status="Resolved" />
              <p>The problem is fixed. Check the admin remark for details.</p>
            </li>
          </ol>
          <p className="steps__note">
            Every change is recorded in the status history under <strong>My complaints</strong>.
          </p>
        </Card>
      </div>
    </>
  );
}

// T14 - Submit complaint form (React Testing Library): empty submit, server error, success.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import SubmitComplaint from '../pages/student/SubmitComplaint.jsx';
import { callsTo, mockFetch } from './mockFetch.js';

const CATEGORIES = {
  status: 200,
  body: {
    categories: [
      { id: 1, name: 'Classroom' },
      { id: 2, name: 'Laboratory' },
      { id: 3, name: 'Furniture' },
      { id: 4, name: 'Electricity' },
      { id: 5, name: 'Internet' }
    ]
  }
};

function renderForm() {
  return render(
    <MemoryRouter initialEntries={['/student/new']}>
      <Routes>
        <Route path="/student/new" element={<SubmitComplaint />} />
        <Route path="/student/complaints" element={<p>My complaints page</p>} />
      </Routes>
    </MemoryRouter>
  );
}

async function fillValidForm(user) {
  await user.selectOptions(await screen.findByLabelText('Category'), 'Electricity');
  await user.type(screen.getByLabelText('Title'), 'Corridor light flickering');
  await user.type(screen.getByLabelText('Location'), 'Block D, Ground Floor');
  await user.type(screen.getByLabelText('Description'), 'The tube light near the stairs flickers all day.');
}

describe('Submit complaint form', () => {
  it('T14 - shows an error for every field on an empty submit and sends nothing (negative)', async () => {
    const fetchMock = mockFetch({ 'GET /api/categories': CATEGORIES });
    const user = userEvent.setup();
    renderForm();

    await screen.findByLabelText('Category'); // wait for categories to load
    await user.click(screen.getByRole('button', { name: 'Submit complaint' }));

    expect(screen.getByText('Please choose a category.')).toBeInTheDocument();
    expect(screen.getByText('Title is required.')).toBeInTheDocument();
    expect(screen.getByText('Location is required.')).toBeInTheDocument();
    expect(screen.getByText('Description is required.')).toBeInTheDocument();
    expect(callsTo(fetchMock, 'POST', '/api/complaints')).toHaveLength(0);
  });

  it('T14b - shows server-side field errors returned by the API (negative)', async () => {
    mockFetch({
      'GET /api/categories': CATEGORIES,
      'POST /api/complaints': {
        status: 400,
        body: {
          error: 'Please correct the highlighted fields.',
          fields: { categoryId: 'Please choose a valid category.' }
        }
      }
    });
    const user = userEvent.setup();
    renderForm();

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit complaint' }));

    expect(await screen.findByText('Please choose a valid category.')).toBeInTheDocument();
    expect(screen.queryByText('My complaints page')).not.toBeInTheDocument();
  });

  it('T14c - submits a valid complaint and opens "My complaints"', async () => {
    const fetchMock = mockFetch({
      'GET /api/categories': CATEGORIES,
      'POST /api/complaints': { status: 201, body: { complaint: { id: 11, status: 'Pending' } } }
    });
    const user = userEvent.setup();
    renderForm();

    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit complaint' }));

    expect(await screen.findByText('My complaints page')).toBeInTheDocument();
    const [[, options]] = callsTo(fetchMock, 'POST', '/api/complaints');
    expect(JSON.parse(options.body)).toEqual({
      categoryId: 4,
      title: 'Corridor light flickering',
      location: 'Block D, Ground Floor',
      description: 'The tube light near the stairs flickers all day.'
    });
  });
});

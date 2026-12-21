// T13 - Login form (React Testing Library): client-side validation, server error, success.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../context/AuthContext.jsx';
import LoginPage from '../pages/LoginPage.jsx';
import { callsTo, mockFetch } from './mockFetch.js';

const NOT_LOGGED_IN = { status: 401, body: { error: 'Please log in to continue.' } };

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/student" element={<p>Student dashboard</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Login form', () => {
  it('T13 - shows field errors on an empty submit and does not call the API (negative)', async () => {
    const fetchMock = mockFetch({ 'GET /api/auth/me': NOT_LOGGED_IN });
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(callsTo(fetchMock, 'POST', '/api/auth/login')).toHaveLength(0);
  });

  it('T13b - shows the server message for wrong credentials and stays on the page (negative)', async () => {
    mockFetch({
      'GET /api/auth/me': NOT_LOGGED_IN,
      'POST /api/auth/login': { status: 401, body: { error: 'Invalid email or password.' } }
    });
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText('Email'), 'sara@campusfix.local');
    await user.type(screen.getByLabelText('Password'), 'WrongPassword');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
    expect(screen.queryByText('Student dashboard')).not.toBeInTheDocument();
  });

  it('T13c - logs in with valid details and opens the student dashboard', async () => {
    const fetchMock = mockFetch({
      'GET /api/auth/me': NOT_LOGGED_IN,
      'POST /api/auth/login': {
        status: 200,
        body: { user: { id: 2, fullName: 'Sara Ahmed', email: 'sara@campusfix.local', role: 'student' } }
      }
    });
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText('Email'), 'sara@campusfix.local');
    await user.type(screen.getByLabelText('Password'), 'Student@123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Student dashboard')).toBeInTheDocument();
    const [[, options]] = callsTo(fetchMock, 'POST', '/api/auth/login');
    expect(JSON.parse(options.body)).toEqual({ email: 'sara@campusfix.local', password: 'Student@123' });
  });
});

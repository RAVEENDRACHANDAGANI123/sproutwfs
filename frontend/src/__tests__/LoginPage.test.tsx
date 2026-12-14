import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/features/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';

describe('LoginPage', () => {
  it('toggles between Sign In and Register and fills synthetic dev credentials', async () => {
    const user = userEvent.setup();
    vi.spyOn(window.localStorage, 'getItem').mockReturnValue(null);

    render(
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    );

    await user.click(
      screen.getByRole('button', { name: /synthetic dev employee/i })
    );
    expect(screen.getByPlaceholderText('name@example.com')).toHaveValue(
      'employee@example.com'
    );

    await user.click(screen.getByRole('button', { name: /^register$/i }));
    expect(
      screen.getByPlaceholderText('Your full name')
    ).toBeInTheDocument();
  });
});

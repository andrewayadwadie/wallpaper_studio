import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en', changeLanguage: vi.fn(), dir: () => 'ltr' },
  }),
  Trans: ({ children }: { children: React.ReactNode }) => children,
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}))

const mockLogin = vi.fn().mockResolvedValue(undefined)
vi.mock('@/shared/store/authStore', () => ({
  useAuthStore: (selector?: (state: Record<string, unknown>) => unknown) => {
    const state = { login: mockLogin, isLoading: false, error: null, isAuthenticated: false }
    return selector ? selector(state) : state
  },
}))

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children }: { children: React.ReactNode }) => children,
}))

import LoginPage from '../LoginPage'

describe('LoginPage', () => {
  it('renders email and password inputs and submit button', () => {
    const { container } = render(<LoginPage />)
    expect(container.querySelector('input[type="email"]')).toBeTruthy()
    expect(container.querySelector('input[type="password"]')).toBeTruthy()
    expect(container.querySelector('button[type="submit"]')).toBeTruthy()
  })

  it('shows validation errors for empty form submission', async () => {
    const user = userEvent.setup()
    const { container } = render(<LoginPage />)
    const submitButton = container.querySelector('button[type="submit"]')!
    await user.click(submitButton)
    await waitFor(() => {
      const errors = container.querySelectorAll('p.text-red-400')
      expect(errors.length).toBeGreaterThan(0)
    })
  })

  it('shows invalid email validation error', async () => {
    const { container } = render(<LoginPage />)
    const emailInput = container.querySelector('input[type="email"]')!
    fireEvent.change(emailInput, { target: { value: 'not-an-email' } })
    const submitButton = container.querySelector('button[type="submit"]')!
    fireEvent.click(submitButton)
    await waitFor(() => {
      expect(screen.getByText('Invalid email address')).toBeInTheDocument()
    })
  })

  it('shows password too short validation error', async () => {
    const { container } = render(<LoginPage />)
    const emailInput = container.querySelector('input[type="email"]')!
    const passwordInput = container.querySelector('input[type="password"]')!
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
    fireEvent.change(passwordInput, { target: { value: 'short' } })
    const submitButton = container.querySelector('button[type="submit"]')!
    fireEvent.click(submitButton)
    await waitFor(() => {
      expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument()
    })
  })
})

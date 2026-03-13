import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en', changeLanguage: vi.fn(), dir: () => 'ltr' },
  }),
  Trans: ({ children }: { children: React.ReactNode }) => children,
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}))

import { PromptInput } from '../components/PromptInput'
import { WALLPAPER_SYSTEM_PROMPT, WALLPAPER_SYSTEM_PROMPT_PREFIX } from '../utils/buildEnrichedPrompt'

describe('PromptInput', () => {
  it('renders the textarea and AI Enhance button', () => {
    const onChange = vi.fn()
    render(<PromptInput value="" onChange={onChange} />)
    expect(screen.getByRole('textbox')).toBeInTheDocument()
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('updates value when user types text', () => {
    const onChange = vi.fn()
    render(<PromptInput value="" onChange={onChange} />)
    const textarea = screen.getByRole('textbox')
    fireEvent.change(textarea, { target: { value: 'A beautiful sunset' } })
    expect(onChange).toHaveBeenCalledWith('A beautiful sunset')
  })

  it('AI Enhance button is always enabled', () => {
    const onChange = vi.fn()
    render(<PromptInput value="" onChange={onChange} />)
    const button = screen.getByRole('button')
    expect(button).not.toBeDisabled()
  })

  it('inserts wallpaper system prompt on empty field when AI Enhance clicked', () => {
    const onChange = vi.fn()
    render(<PromptInput value="" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button'))
    expect(onChange).toHaveBeenCalledWith(WALLPAPER_SYSTEM_PROMPT)
  })

  it('prepends system prompt to existing value when AI Enhance clicked', () => {
    const onChange = vi.fn()
    render(<PromptInput value="A forest in autumn" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button'))
    const called = onChange.mock.calls[0]![0] as string
    expect(called.startsWith(WALLPAPER_SYSTEM_PROMPT_PREFIX)).toBe(true)
    expect(called).toContain('A forest in autumn')
  })

  it('does not duplicate system prompt when AI Enhance clicked twice', () => {
    const onChange = vi.fn()
    const { rerender } = render(<PromptInput value="A forest" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button'))
    const afterFirst = onChange.mock.calls[0]![0] as string

    // Simulate the value being updated with the result from first click
    rerender(<PromptInput value={afterFirst} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button'))
    const afterSecond = onChange.mock.calls[1]![0] as string

    // System prompt prefix should appear exactly once
    const count = (afterSecond.match(new RegExp(WALLPAPER_SYSTEM_PROMPT_PREFIX, 'g')) ?? []).length
    expect(count).toBe(1)
  })
})

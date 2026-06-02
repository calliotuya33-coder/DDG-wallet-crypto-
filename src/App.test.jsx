import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('./components/WalletDashboard', () => ({
  default: () => <div>Mocked Dashboard</div>,
}))

import App from './App'

describe('App', () => {
  it('renders the dashboard placeholder', () => {
    render(<App />)
    expect(screen.getByText('Mocked Dashboard')).toBeInTheDocument()
  })
})

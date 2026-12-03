import { useState } from 'react'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import EnergyForecast, { type BestWindow } from '../EnergyForecast'

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
})

function ForecastWithState() {
    const [bestWindow, setBestWindow] = useState<BestWindow | null>(null)

    return (
        <EnergyForecast
            bestWindow={bestWindow}
            onWindowChange={setBestWindow}
        />
    )
}

it('shows the recommended overnight window for the selected duration', async () => {
    // given
    const days = [
        { date: '2026-12-03', mix: { wind: 40, gas: 60 }, cleanShare: 40 },
        { date: '2026-12-04', mix: { wind: 50, gas: 50 }, cleanShare: 50 },
        { date: '2026-12-05', mix: { wind: 45, gas: 55 }, cleanShare: 45 },
    ]

    const recommendedWindow: BestWindow = {
        startsAt: '2026-12-04T22:00:00Z',
        endsAt: '2026-12-05T01:00:00Z',
        averageCleanShare: 48.3,
    }

    const fetchMock = vi.fn<typeof fetch>(async input => {
        switch (input) {
            case '/api/energy/mix':
                return Response.json(days)
            case '/api/energy/best-window?hours=3':
                return Response.json(recommendedWindow)
            default:
                throw new Error(`Unexpected request: ${String(input)}`)
        }
    })

    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    render(<ForecastWithState />)

    // when
    await user.selectOptions(
        screen.getByRole('combobox', { name: /duration/i }),
        '3',
    )
    await user.click(screen.getByRole('button', { name: 'Show' }))

    // then
    expect(fetchMock).toHaveBeenCalledWith('/api/energy/best-window?hours=3')

    const result = await screen.findByRole('status')
    expect(result).toHaveTextContent('Recommended window')
    expect(result).toHaveTextContent('22:00–01:00')
    expect(result).toHaveTextContent(/4\s*[–-]\s*5\s+Dec\b/)
    expect(result).toHaveTextContent('48.3% clean energy')
})
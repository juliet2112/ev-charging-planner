import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../App'

vi.mock('../components/ChargerMap', () => ({ default: () => null }))
vi.mock('../EnergyForecast', () => ({ default: () => null }))
vi.mock('../components/MyReservations', () => ({ default: () => null }))
vi.mock('../components/ReservationForm', () => ({ default: () => null }))

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.useRealTimers()
})

it('updates the same calendar when switching between chargers', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-02T09:00:00Z'))

    const chargers = [
        { id: 1, powerKw: 50, latitude: 51.5, longitude: -0.1 },
        { id: 3, powerKw: 75, latitude: 51.6, longitude: -0.2 },
    ]

    const fetchMock = vi.fn<typeof fetch>(async input => {
        switch (String(input)) {
            case '/api/chargers':
                return Response.json(chargers)

            case '/api/chargers/1/busy-slots':
                return Response.json([{
                    startsAt: '2026-12-02T10:00:00Z',
                    endsAt: '2026-12-02T10:30:00Z',
                }])

            case '/api/chargers/3/busy-slots':
                return Response.json([{
                    startsAt: '2026-12-02T14:00:00Z',
                    endsAt: '2026-12-02T14:30:00Z',
                }])

            default:
                throw new Error(`Unexpected request: ${String(input)}`)
        }
    })

    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    render(<App />)

    const picker = await screen.findByRole('combobox', { name: /charging station/i })

    async function checkCalendar(chargerId: string, reservedTime: string) {
        await user.selectOptions(picker, chargerId)

        await waitFor(() => {
            const headings = screen.getAllByRole('heading', { name: 'Charger availability' })
            expect(headings).toHaveLength(1)

            const reservedLabel = screen.getByText('Reserved', { exact: true })
            const slot = reservedLabel.closest('li')
            expect(slot).not.toBeNull()
            expect(within(slot!).getByText(reservedTime)).toBeVisible()
        })
    }

    await checkCalendar('1', '10:00')
    await checkCalendar('3', '14:00')
    await checkCalendar('1', '10:00')
})
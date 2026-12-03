import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import ReservationForm from '../components/ReservationForm'

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.useRealTimers()
})

it('shows a conflict message when the charger is already booked', async () => {
    // given
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-02T09:00:00Z'))

    const fetchMock = vi.fn().mockResolvedValue(
        new Response(null, { status: 409 }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const user = userEvent.setup()
    const onReserved = vi.fn()
    render(<ReservationForm chargerId="1" onReserved={onReserved} />)

    // when
    await user.selectOptions(
        screen.getByLabelText('Time'),
        String(Date.parse('2026-12-02T10:00:00Z')),
    )
    await user.click(screen.getByRole('button', { name: 'Reserve' }))

    // then
    expect(await screen.findByRole('status')).toHaveTextContent(
        'This charger is already reserved for that time.',
    )
    expect(onReserved).not.toHaveBeenCalled()
})

it('sends the selected charger, start time and duration', async () => {
    // given
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-02T09:00:00Z'))

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(null, { status: 201 }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const user = userEvent.setup()
    const onReserved = vi.fn()
    render(<ReservationForm chargerId="3" onReserved={onReserved} />)

    // when
    const start = '2026-12-02T10:00:00.000Z'
    await user.selectOptions(screen.getByLabelText('Time'), String(Date.parse(start)))
    await user.selectOptions(screen.getByLabelText('Duration'), '3')
    await user.click(screen.getByRole('button', { name: 'Reserve' }))

    // then
    expect(await screen.findByRole('status')).toHaveTextContent('Reservation confirmed.')
    expect(onReserved).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/reservations')
    expect(options?.method).toBe('POST')
    expect(JSON.parse(String(options?.body))).toMatchObject({
        chargerId: 3,
        startsAt: start,
        hours: 3,
        clientId: expect.any(String),
    })
})
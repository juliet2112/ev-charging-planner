import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import MyReservations from '../components/MyReservations'

const pastReservation = {
    id: 11,
    chargerId: 1,
    startsAt: '2026-12-02T10:00:00Z',
    endsAt: '2026-12-02T12:00:00Z',
}

const activeReservation = {
    id: 22,
    chargerId: 3,
    startsAt: '2026-12-02T14:00:00Z',
    endsAt: '2026-12-02T16:00:00Z',
}

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-02T12:00:00Z'))
})

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.useRealTimers()
})

it('shows finished reservations in Past without a cancel button', async () => {
    const fetchMock = vi.fn().mockImplementation(async () =>
        Response.json([pastReservation, activeReservation]),
    )
    vi.stubGlobal('fetch', fetchMock)

    const user = userEvent.setup()
    render(<MyReservations revision={0} onCancelled={vi.fn()} />)

    expect(await screen.findByRole('heading', { name: 'Charger #3' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Charger #1' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Past' }))

    expect(screen.getByRole('heading', { name: 'Charger #1' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Charger #3' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument()
})

it('removes a cancelled reservation and notifies the parent', async () => {
    let reservations = [activeReservation]

    const fetchMock = vi.fn<typeof fetch>(async (_url, options) => {
        if (options?.method === 'DELETE') {
            reservations = []
            return new Response(null, { status: 204 })
        }

        return Response.json(reservations)
    })

    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    const onCancelled = vi.fn()

    const { rerender } = render(
        <MyReservations revision={0} onCancelled={onCancelled} />,
    )

    await screen.findByRole('heading', { name: 'Charger #3' })

    const cancelButton = screen.getByRole('button', { name: 'Cancel' })
    await user.click(cancelButton)

    expect(await screen.findByRole('status')).toHaveTextContent('Reservation cancelled.')

    const deleteRequests = fetchMock.mock.calls.filter(
        ([, options]) => options?.method === 'DELETE',
    )
    expect(deleteRequests).toHaveLength(1)
    expect(onCancelled).toHaveBeenCalledTimes(1)

    rerender(<MyReservations revision={1} onCancelled={onCancelled} />)

    await waitFor(() => {
        expect(screen.queryByRole('heading', { name: 'Charger #3' })).not.toBeInTheDocument()
    })
})
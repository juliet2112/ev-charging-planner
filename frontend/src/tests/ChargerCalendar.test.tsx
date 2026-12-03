import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ChargerCalendar from '../components/ChargerCalendar'

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-02T09:00:00Z'))
})

afterEach(() => {
    cleanup()
    vi.useRealTimers()
})

it('shows a slot as available when the previous reservation ends', () => {
    render(
        <ChargerCalendar
            busySlots={[{
                startsAt: '2026-12-02T10:00:00Z',
                endsAt: '2026-12-02T11:00:00Z',
            }]}
            bestWindow={null}
        />,
    )

    const today = screen.getAllByRole('list')[0]
    const slots = within(today).getAllByRole('listitem')

    const statuses = ['09:30', '10:00', '10:30', '11:00'].map(time => {
        const row = slots.find(slot => within(slot).queryByText(time))
        return row?.textContent
    })

    expect(statuses).toEqual([
        expect.stringContaining('Available'),
        expect.stringContaining('Reserved'),
        expect.stringContaining('Reserved'),
        expect.stringContaining('Available'),
    ])
})

it('highlights a recommended window across two calendar days', () => {
    render(
        <ChargerCalendar
            busySlots={[]}
            bestWindow={{
                startsAt: '2026-12-03T23:30:00Z',
                endsAt: '2026-12-04T00:30:00Z',
                averageCleanShare: 70,
            }}
        />,
    )

    const days = screen.getAllByRole('list')

    const highlightedTimes = days.map(day =>
        within(day)
            .getAllByRole('listitem')
            .filter(slot => slot.classList.contains('calendar-slot--recommended'))
            .map(slot => slot.querySelector('time')?.textContent),
    )

    expect(highlightedTimes).toEqual([
        [],         // 2 grudnia
        ['23:30'],  // 3 grudnia
        ['00:00'],  // 4 grudnia
    ])
})
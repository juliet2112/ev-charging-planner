import type {BestWindow} from "../EnergyForecast.tsx";
import { getDaySlots, getUkDay, slotLength } from './calendarTime'

type BusySlot = {
    startsAt: string
    endsAt: string
}

type Props = {
    busySlots: BusySlot[]
    bestWindow: BestWindow | null
}

const ukSlotTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit'
})


export default function ChargerCalendar({ busySlots, bestWindow }: Props) {
    const today = getUkDay(new Date())

    const days = [0, 1, 2].map(offset => {
        const date = new Date(`${today}T00:00:00Z`)
        date.setUTCDate(date.getUTCDate() + offset)
        return date.toISOString().slice(0, 10)
    })

    return (
        <section>
            <h2>Charger availability</h2>
            {bestWindow && (
                <p className="calendar-legend">
                    <span className="calendar-legend-outline" aria-hidden="true" />
                    Cleanest window
                </p>
            )}

            <div className="calendar-grid">
                {days.map((date) => (
                    <section key={date} className="calendar-day">
                        <p className="calendar-date">{date}</p>

                        <ul className="calendar-slots">
                            {getDaySlots(date).map(start => {
                                const end = start + slotLength

                                const reserved = busySlots.some(slot =>
                                    Date.parse(slot.startsAt) < end &&
                                    Date.parse(slot.endsAt) > start
                                )

                                const recommended = bestWindow !== null &&
                                    Date.parse(bestWindow.startsAt) < end &&
                                    Date.parse(bestWindow.endsAt) > start

                                const className = [
                                    'calendar-slot',
                                    reserved && 'calendar-slot--reserved',
                                    recommended && 'calendar-slot--recommended',
                                ].filter(Boolean).join(' ')

                                return (
                                    <li key={start} className={className}>
                                        <time dateTime={new Date(start).toISOString()}>
                                            {ukSlotTime.format(new Date(start))}
                                        </time>
                                        <span>{reserved ? 'Reserved' : 'Available'}</span>
                                    </li>
                                )
                            })}
                        </ul>
                    </section>
                ))}
            </div>
        </section>
    )
}

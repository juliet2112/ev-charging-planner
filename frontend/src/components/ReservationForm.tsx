import { useState, type FormEvent } from 'react'
import { getDaySlots, getUkDay } from './calendarTime'
import { getClientId } from '../clientId'

type Props = {
    chargerId: string
    onReserved: () => void
}

const londonTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'shortOffset',
})

export default function ReservationForm({ chargerId, onReserved }: Props) {
    const [date, setDate] = useState(() => getUkDay(new Date()))
    const [start, setStart] = useState('')
    const [hours, setHours] = useState(2)
    const [submitting, setSubmitting] = useState(false)
    const [message, setMessage] = useState('')
    const [now, setNow] = useState(() => Date.now())

    const startOptions = getDaySlots(date).filter(slot => slot > now)

    async function reserve(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (!start || Number(start) <= Date.now()) {
            setMessage('Choose a start time in the future.')
            return
        }

        setSubmitting(true)
        setMessage('')

        try {
            const response = await fetch('/api/reservations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chargerId: Number(chargerId),
                    clientId: getClientId(),
                    startsAt: new Date(Number(start)).toISOString(),
                    hours,
                }),
            })

            if (response.status === 409) {
                setMessage('This charger is already reserved for that time.')
                return
            }

            if (!response.ok) throw new Error(`HTTP ${response.status}`)

            setMessage('Reservation confirmed.')
            onReserved()
        } catch {
            setMessage('Could not create the reservation. Please try again.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form className="reservation-form" onSubmit={reserve}>
            <h2>Reserve charger #{chargerId}</h2>

            <fieldset disabled={submitting}>
                <label>
                    Date{' '}
                    <input
                        type="date"
                        min={getUkDay(new Date(now))}
                        value={date}
                        required
                        onChange={event => {
                            setNow(Date.now())
                            setDate(event.target.value)
                            setStart('')
                            setMessage('')
                        }}
                    />
                </label>{' '}

                <label>
                    Time{' '}
                    <select
                        value={start}
                        required
                        onChange={event => setStart(event.target.value)}
                    >
                        <option value="">Choose a time…</option>
                        {startOptions.map(slot => (
                            <option key={slot} value={slot}>
                                {londonTime.format(slot)}
                            </option>
                        ))}
                    </select>
                </label>{' '}

                <label>
                    Duration{' '}
                    <select value={hours} onChange={event => setHours(Number(event.target.value))}>
                        {[1, 2, 3, 4, 5, 6].map(value => (
                            <option key={value} value={value}>
                                {value} {value === 1 ? 'hour' : 'hours'}
                            </option>
                        ))}
                    </select>
                </label>{' '}
                <button type="submit" disabled={!start} className="reserve-button">
                    {submitting ? 'Reserving…' : 'Reserve'}
                </button>
            </fieldset>

            {message && <p role="status">{message}</p>}
        </form>
    )
}
import { useEffect, useState } from 'react'
import { getClientId } from '../clientId'

type Reservation = {
    id: number
    chargerId: number
    startsAt: string
    endsAt: string
}

type Props = {
    revision: number
    onCancelled: () => void
}

const londonDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    dateStyle: 'medium',
})

const londonTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
})

function formatReservationTime({ startsAt, endsAt }: Reservation) {
    const start = new Date(startsAt)
    const end = new Date(endsAt)
    const startDate = londonDate.format(start)
    const endDate = londonDate.format(end)
    const startTime = londonTime.format(start)
    const endTime = londonTime.format(end)

    return startDate === endDate
        ? `${startTime}–${endTime} · ${startDate}`
        : `${startTime} · ${startDate} – ${endTime} · ${endDate}`
}

export default function MyReservations({ revision, onCancelled }: Props) {
    const [reservations, setReservations] = useState<Reservation[] | null>(null)
    const [loadError, setLoadError] = useState(false)
    const [cancellingId, setCancellingId] = useState<number | null>(null)
    const [message, setMessage] = useState('')
    const [tab, setTab] = useState<"active" | "past">("active")
    const [now, setNow] = useState(() => Date.now())

    const visibleReservations = (reservations ?? []).filter(reservation =>{
        const end = Date.parse(reservation.endsAt)
        return tab === "active" ? end > now : end <= now
    })

    useEffect(() => {
        const controller = new AbortController()

        async function loadReservations() {
            try {
                const response = await fetch(
                    `/api/reservations?clientId=${getClientId()}`,
                    { signal: controller.signal },
                )
                if (!response.ok) throw new Error(`HTTP ${response.status}`)

                const data: Reservation[] = await response.json()
                if (!controller.signal.aborted) {
                    setReservations(data)
                    setLoadError(false)
                }
            } catch {
                if (!controller.signal.aborted) setLoadError(true)
            }
        }

        void loadReservations()
        return () => controller.abort()
    }, [revision])

    async function cancelReservation(id: number) {
        setCancellingId(id)
        setMessage('')

        try {
            const response = await fetch(
                `/api/reservations/${id}?clientId=${getClientId()}`,
                { method: 'DELETE' },
            )
            if (!response.ok) throw new Error(`HTTP ${response.status}`)

            setReservations(current => current?.filter(item => item.id !== id) ?? null)
            setMessage('Reservation cancelled.')
            onCancelled()
        } catch {
            setMessage('Could not cancel the reservation. Please try again.')
        } finally {
            setCancellingId(null)
        }
    }

    return (
        <section className="my-reservations">
            <h2>My reservations</h2>
            <div className="reservation-tabs">
                <button type="button"
                        aria-pressed={tab === "active"}
                        onClick={()=> {
                            setTab("active")
                            setNow(Date.now())
                        }}>
                    Active
                </button>
                <button type="button"
                        aria-pressed={tab === "past"}
                        onClick={()=> {
                            setTab("past")
                            setNow(Date.now())
                        }}>
                    Past
                </button>
            </div>


            {loadError ? (
                <p>Could not load your reservations.</p>
            ) : reservations === null ? (
                <p>Loading your reservations…</p>
            ) : visibleReservations.length === 0 ? (
                <p>You have no reservations.</p>
            ) : (
                <ul className="reservation-list">
                    {visibleReservations.map(reservation => (
                        <li key={reservation.id} className="reservation-card">
                            <h3>Charger #{reservation.chargerId}</h3>
                            <p>{formatReservationTime(reservation)}</p>
                            {tab === 'active' && (
                                <button
                                    type="button"
                                    className="reservation-cancel"
                                    disabled={cancellingId !== null}
                                    onClick={() => void cancelReservation(reservation.id)}
                                >
                                    {cancellingId === reservation.id ? 'Cancelling…' : 'Cancel'}
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {message && <p role="status">{message}</p>}
        </section>
    )
}
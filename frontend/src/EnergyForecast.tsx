import { useEffect, useState } from 'react'

type DailyMix = {
    date: string
    mix: Record<string, number>
    cleanShare: number | null
}

export type BestWindow = {
    startsAt: string
    endsAt: string
    averageCleanShare: number
}

type Props = {
    bestWindow: BestWindow | null
    onWindowChange: (window: BestWindow | null) => void
}

const windowTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
})

const windowDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    day: 'numeric',
    month: 'short',
})

const fuelColors: Record<string, string> = {
    wind: '#0F766E',
    nuclear: '#166534',
    hydro: '#0E7490',
    solar: '#A3E635',
    biomass: '#65A30D',
    gas: '#334155',
    coal: '#292524',
    imports: '#64748B',
    other: '#CBD5E1',
}

const cleanFuels = new Set(['wind', 'nuclear', 'hydro', 'solar', 'biomass'])

export default function EnergyForecast({ bestWindow, onWindowChange }: Props) {
    const [days, setDays] = useState<DailyMix[] | null>(null)
    const [mixError, setMixError] = useState(false)
    const [hours, setHours] = useState(2)
    const [searching, setSearching] = useState(false)
    const [windowMessage, setWindowMessage] = useState('')

    useEffect(() => {
        const controller = new AbortController()

        async function loadMix() {
            try {
                const response = await fetch('/api/energy/mix', {
                    signal: controller.signal,
                })
                if (!response.ok) throw new Error(`HTTP ${response.status}`)

                const data: DailyMix[] = await response.json()
                if (!controller.signal.aborted) setDays(data)
            } catch {
                if (!controller.signal.aborted) setMixError(true)
            }
        }

        void loadMix()
        return () => controller.abort()
    }, [])

    const highestShare = Math.max(
        ...(days ?? []).flatMap(day => day.cleanShare === null ? [] : [day.cleanShare]),
    )

    async function findBestWindow() {
        setSearching(true)
        setWindowMessage('')
        onWindowChange(null)

        try {
            const response = await fetch(`/api/energy/best-window?hours=${hours}`)

            if (response.status === 404) {
                setWindowMessage('No continuous charging window found for this duration.')
                return
            }

            if (!response.ok) throw new Error(`HTTP ${response.status}`)

            const data: BestWindow = await response.json()
            onWindowChange(data)
        } catch {
            setWindowMessage('Could not load the recommended charging window.')
        } finally {
            setSearching(false)
        }
    }

    return (
        <section>
            <h2>Energy forecast</h2>

            {mixError ? (
                <p>Could not load the energy mix.</p>
            ) : days === null ? (
                <p>Loading energy mix…</p>
            ) : (
                days.map(day => {
                    const orderedFuels = [
                        ...new Set([...Object.keys(fuelColors), ...Object.keys(day.mix)]),
                    ]

                    const segments = orderedFuels
                        .map(fuel => ({ fuel, share: day.mix[fuel] ?? 0 }))
                        .filter(({ share }) => share > 0)

                    const firstOtherIndex = segments.findIndex(({ fuel }) => !cleanFuels.has(fuel))
                return(
                    <article key={day.date}>
                        <h3>{day.date}</h3>
                        {day.cleanShare === null ? (
                            <p>No forecast data.</p>
                        ) : (
                            <>
                                <p className="clean-energy-summary">
                                    <span>Clean energy: <strong>{day.cleanShare.toFixed(1)}%</strong></span>

                                    {day.cleanShare === highestShare && (
                                        <span className="cleanest-day-label">Cleanest day</span>
                                    )}
                                </p>
                                <div className="mix-bar" aria-hidden="true">
                                    {segments.map(({ fuel, share }, index) => (
                                        <div
                                            key={fuel}
                                            className="mix-segment"
                                            style={{
                                                flexGrow: share,
                                                backgroundColor: fuelColors[fuel] ?? '#64748B',
                                                color: ['solar', 'biomass', 'other'].includes(fuel) ? '#172033' : '#fff',
                                                boxShadow:
                                                    firstOtherIndex > 0 && index === firstOtherIndex
                                                        ? 'inset 2px 0 #fff'
                                                        : undefined,
                                            }}
                                            title={`${fuel}: ${share.toFixed(1)}%`}
                                        >
                                            {share >= 10 && `${share.toFixed(1)}%`}
                                        </div>
                                    ))}
                                </div>

                                <ul className="mix-legend">
                                    {segments.map(({ fuel, share }) => (
                                        <li key={fuel}>
                                          <span
                                              className="mix-swatch"
                                              style={{ backgroundColor: fuelColors[fuel] ?? '#64748b' }}
                                              aria-hidden="true"
                                          />
                                            <span>{fuel} {share.toFixed(1)}%</span>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </article>
                )
                })
            )}
            <div className="window-finder">
            <h3>The cleanest charging window</h3>
            <label>
                Duration: {' '}
                <select
                    value={hours}
                    disabled={searching}
                    onChange={event => {
                        setHours(Number(event.target.value))
                        setWindowMessage('')
                        onWindowChange(null)
                    }}
                >
                    {[1, 2, 3, 4, 5, 6].map(value => (
                        <option key={value} value={value}>
                            {value} {value === 1 ? 'hour' : 'hours'}
                        </option>
                    ))}
                </select>
            </label>{' '}
            <button type="button" disabled={searching} onClick={findBestWindow} className="window-finder-button">
                {searching ? 'Searching…' : 'Show'}
            </button>

            {windowMessage && <p role="status">{windowMessage}</p>}

                {bestWindow && (
                    <div className="window-result" role="status">
                        <strong>Recommended window</strong>

                        <p className="window-result-time">
                            {`${windowTime.format(new Date(bestWindow.startsAt))}–${windowTime.format(new Date(bestWindow.endsAt))}`}
                        </p>

                        <p className="window-result-summary">
                            {windowDate.formatRange(
                                new Date(bestWindow.startsAt),
                                new Date(bestWindow.endsAt),
                            )}
                            {' · '}
                            {bestWindow.averageCleanShare.toFixed(1)}% clean energy
                        </p>
                    </div>
                )}
            </div>
        </section>
    )
}
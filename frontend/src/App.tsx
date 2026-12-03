import { useEffect, useState } from 'react'
import EnergyForecast, { type BestWindow } from './EnergyForecast'
import ChargerCalendar from './components/ChargerCalendar'
import ReservationForm from './components/ReservationForm'
import MyReservations from './components/MyReservations'
import ChargerMap from "./components/ChargerMap.tsx";

type Charger = {
  id: number
  powerKw: number
  latitude: number
  longitude: number
}

type BusySlot = {
  startsAt: string
  endsAt: string
}

export default function App() {
  const [chargers, setChargers] = useState<Charger[] | null>(null)
  const [error, setError] = useState(false)
  const [chargerId, setChargerId] = useState('')
  const [busySlots, setBusySlots] = useState<BusySlot[] | null>(null)
  const [slotsError, setSlotsError] = useState(false)
  const [bestWindow, setBestWindow] = useState<BestWindow | null>(null)
  const [slotsRevision, setSlotsRevision] = useState(0)
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
      localStorage.getItem('theme') === 'light' ? 'light' : 'dark',
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
  }, [theme])

  function selectCharger(id: string) {
    setBusySlots(null)
    setSlotsError(false)
    setChargerId(id)
  }

  useEffect(() => {
    const controller = new AbortController()

    async function loadChargers() {
      try {
        const response = await fetch('/api/chargers', {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)

        const data: Charger[] = await response.json()
        if (!controller.signal.aborted) setChargers(data)
      } catch {
        if (!controller.signal.aborted) setError(true)
      }
    }

    void loadChargers()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!chargerId) return

    const controller = new AbortController()

    async function loadBusySlots() {
      try {
        const response = await fetch(`/api/chargers/${chargerId}/busy-slots`, {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)

        const data: BusySlot[] = await response.json()
        if (!controller.signal.aborted) setBusySlots(data)
      } catch {
        if (!controller.signal.aborted) setSlotsError(true)
      }
    }

    void loadBusySlots()
    return () => controller.abort()
  }, [chargerId, slotsRevision])

  return (
      <>
      <div className="theme-controls">
        <button
            type="button"
            onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
      <div className="planner-layout">
        <aside className="planner-sidebar">
          <EnergyForecast bestWindow={bestWindow} onWindowChange={setBestWindow} />
        </aside>
      <main className="planner-main">
        <h1>Charging stations</h1>
        <ChargerMap
            chargers={chargers ?? []}
            onSelectCharger={id => {
              if (String(id) !== chargerId) selectCharger(String(id))
            }}
        />
        {error ? (
            <p>Could not load charging stations.</p>
        ) : chargers === null ? (
            <p>Loading charging stations…</p>
        ) : (
            <section>
              <label className="charger-picker">
                <span>Charging station</span>
                <select
                    value={chargerId}
                    onChange={event => selectCharger(event.target.value)}
                >
                  <option value="">Select a charger</option>
                  {chargers?.map(charger => (
                      <option key={charger.id} value={charger.id}>
                        Charger #{charger.id} · {charger.powerKw} kW
                      </option>
                  ))}
                </select>
              </label>

              {chargerId && (
                  slotsError ? (
                      <p>Could not load reservations.</p>
                  ) : busySlots === null ? (
                      <p>Loading reservations…</p>
                  ) : (
                      <div className="charger-availability">
                        <ChargerCalendar busySlots={busySlots} bestWindow={bestWindow} />
                      </div>
                  )
              )}

              {chargerId && (
                  <ReservationForm
                      key={chargerId}
                      chargerId={chargerId}
                      onReserved={() => setSlotsRevision(previous => previous + 1)}
                  />
              )}

              <MyReservations
                  revision={slotsRevision}
                  onCancelled={() => setSlotsRevision(previous => previous + 1)}
              />
            </section>
        )}
      </main>
      </div>
      </>
  )
}



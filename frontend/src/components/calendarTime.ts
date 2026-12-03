
const ukDate = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
})

export function getUkDay(date: Date) {
    const parts = ukDate.formatToParts(date)
    const getPart = (type: string) => parts.find(part => part.type === type)?.value
    return `${getPart('year')}-${getPart('month')}-${getPart('day')}`
}

export const slotLength = 30 * 60 * 1000

export function getDaySlots(selectedDate: string) {
    if (!selectedDate) return []

    const midnightUtc = Date.parse(`${selectedDate}T00:00:00Z`)
    const slots: number[] = []

    for (let start = midnightUtc - 2 * slotLength;
         start < midnightUtc + 48 * slotLength;
         start += slotLength) {
        if (getUkDay(new Date(start)) === selectedDate) {
            slots.push(start)
        }
    }

    return slots
}
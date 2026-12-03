export function getClientId() {
    const saved = localStorage.getItem('charging-planner-client-id')
    if (saved) return saved

    const id = crypto.randomUUID()
    localStorage.setItem('charging-planner-client-id', id)
    return id
}
// FR-23: раз на хвилину прострочує резервування, термін яких минув, і перераховує вільні сьогодні
// примірники (новий день). Застосунок працює одним процесом; якщо їх стане кілька, це теж безпечно:
// UPDATE ... WHERE status = ... змінить кожне резервування лише один раз.

const MAINTENANCE_INTERVAL_MS = 60_000

async function runMaintenance() {
  await expireOverdueAndPublish()
  await refreshAvailabilityAndPublish()
}

export default defineNitroPlugin((nitroApp) => {
  const timer = setInterval(() => {
    runMaintenance().catch((error: unknown) => {
      console.error('Не вдалося оновити стан резервувань', error)
    })
  }, MAINTENANCE_INTERVAL_MS)
  // Таймер не тримає процес живим і зупиняється разом із сервером
  timer.unref()
  nitroApp.hooks.hook('close', () => clearInterval(timer))
})

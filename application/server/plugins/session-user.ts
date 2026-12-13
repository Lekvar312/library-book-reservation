// Роль і блокування в стані сесії клієнта — з БД, а не з cookie (FR-32, FR-33).
// Cookie могла бути видана до того, як адміністратор змінив роль чи заблокував користувача. Сервер їй і так
// не довіряє (requireRole, WebSocket читають БД), а клієнту актуальна роль потрібна для навігації.
// Хук змінює лише відповідь GET /api/_auth/session і не переписує cookie: так оновлення сесії після зміни ролі
// не може повернути cookie, яку тим часом очистив вихід в іншій вкладці.

export default defineNitroPlugin(() => {
  sessionHooks.hook('fetch', async (session, event) => {
    if (!session.user) return

    const user = await loadActiveUser(session.user.id)
    if (!user) {
      // Заблокований чи видалений: сесію завершуємо
      await clearUserSession(event)
      delete session.user
      return
    }

    session.user = toSessionUser(user)
  })
})

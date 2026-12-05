/** Вихід із системи з переходом на головну. */
export function useLogout() {
  const { clear } = useUserSession()

  return async function logout() {
    await clear()
    await navigateTo(PAGE_ROUTES.HOME)
  }
}

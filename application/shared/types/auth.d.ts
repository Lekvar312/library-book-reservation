// Дані користувача, що зберігаються в сесійній cookie (nuxt-auth-utils)
declare module '#auth-utils' {
  interface User {
    id: number
    name: string
    email: string
    role: 'user' | 'librarian' | 'admin'
  }
}

export {}

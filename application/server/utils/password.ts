import { hash, verify } from '@node-rs/argon2'

// NFR-04: паролі зберігаються лише як хеш argon2id (параметри за замовчуванням бібліотеки, рекомендовані OWASP)

export function hashUserPassword(password: string): Promise<string> {
  return hash(password)
}

/**
 * Хеш-«пустушка» для випадку, коли користувача з таким email немає.
 * Перевірка з ним триває стільки ж, скільки справжня, тож за часом відповіді
 * не можна дізнатися, чи зареєстрований email. Обчислюється один раз, при першому вході.
 */
const DUMMY_PASSWORD = 'dummy-password-for-constant-time-login'
let dummyHash: Promise<string> | undefined

function getDummyHash(): Promise<string> {
  dummyHash ??= hash(DUMMY_PASSWORD)
  return dummyHash
}

/**
 * Перевіряє пароль. Якщо хешу немає (користувача не знайдено) — однаково виконує
 * повну перевірку з хешем-«пустушкою» і повертає false.
 */
export async function verifyUserPassword(passwordHash: string | undefined, password: string): Promise<boolean> {
  const hashToCheck = passwordHash ?? await getDummyHash()
  try {
    const matches = await verify(hashToCheck, password)
    return passwordHash !== undefined && matches
  }
  catch {
    return false
  }
}

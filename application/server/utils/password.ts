import { hash, verify } from '@node-rs/argon2'

// NFR-04: паролі зберігаються лише як хеш argon2id (параметри за замовчуванням бібліотеки, рекомендовані OWASP)

export function hashUserPassword(password: string): Promise<string> {
  return hash(password)
}

export async function verifyUserPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password)
  }
  catch {
    return false
  }
}

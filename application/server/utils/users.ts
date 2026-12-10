import { users } from '../db/schema'

/** Поля користувача, які бачить адмінка: без хешу пароля. */
export const adminUserColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
  isBlocked: users.isBlocked,
  createdAt: users.createdAt,
}

import type { ReservationStatus } from './reservation-status'
import type { ReservationDto } from './reservations'

// Протокол WebSocket-каналу. Сокет працює лише в один бік: сервер повідомляє про зміни,
// а самі зміни клієнт робить через HTTP API. Від клієнта приймається тільки ping.

/** Адреса WebSocket-з'єднання (server/routes/_ws.ts). */
export const REALTIME_PATH = '/_ws'

/** Як часто клієнт надсилає ping, щоб проксі не закрив «тихе» з'єднання. */
export const REALTIME_PING_INTERVAL_MS = 25_000

/** Повідомлення, довші за це, сервер не розбирає й закриває з'єднання: клієнт надсилає лише ping. */
export const REALTIME_MAX_CLIENT_MESSAGE_LENGTH = 64

/** Код закриття з'єднання, після якого клієнт одразу перепідключається: змінилися роль чи блокування. */
export const REALTIME_REAUTH_CLOSE_CODE = 4001

/**
 * Змінилася доступність книги: availableCopies — вільні сьогодні; крім того, могла змінитися зайнятість
 * на інші дні, тож відкритий календар книги перечитується. Отримують усі, зокрема гості.
 */
export interface BookAvailabilityMessage {
  type: 'book:availability'
  bookId: number
  availableCopies: number
}

/** Резервування створено або змінено його статус. Отримують власник і персонал бібліотеки. */
export interface ReservationChangedMessage {
  type: 'reservation:changed'
  reservation: ReservationDto
  /** null — резервування щойно створено */
  previousStatus: ReservationStatus | null
  /** Хто зробив зміну: власник не отримує сповіщення про власні дії. null — система (прострочення) */
  actorId: number | null
}

export interface PongMessage {
  type: 'pong'
}

export type ServerMessage = BookAvailabilityMessage | ReservationChangedMessage | PongMessage

export interface PingMessage {
  type: 'ping'
}

export type ClientMessage = PingMessage

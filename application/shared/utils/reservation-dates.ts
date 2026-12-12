import { z } from 'zod'

// Період резервування: читач бронює книгу на цілі дні «з … по …» включно.
// Дати — рядки YYYY-MM-DD без часу й часового поясу (як колонки date у PostgreSQL),
// а «сьогодні» рахується за часом бібліотеки, а не сервера (у Docker сервер працює в UTC).

/** Часовий пояс бібліотеки: від нього залежить, який сьогодні день і коли спливає термін. */
export const LIBRARY_TIME_ZONE = 'Europe/Kyiv'

const MS_PER_DAY = 24 * 60 * 60 * 1000
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** Дата YYYY-MM-DD */
export type IsoDate = string

function toUtcMs(date: IsoDate): number {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]
  return Date.UTC(year, month - 1, day)
}

function isRealDate(value: string): boolean {
  return ISO_DATE_PATTERN.test(value) && new Date(toUtcMs(value)).toISOString().startsWith(value)
}

export const isoDateSchema = z
  .string({ error: 'Вкажіть дату' })
  .refine(isRealDate, { error: 'Невірна дата' })

/** Сьогоднішня дата в бібліотеці. */
export function libraryToday(now: Date = new Date()): IsoDate {
  // en-CA форматує дату саме як YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: LIBRARY_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** @example addDays('2026-12-30', 3) // '2027-01-02' */
export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(toUtcMs(date) + days * MS_PER_DAY).toISOString().slice(0, 10)
}

/** Скільки днів у періоді, обидва кінці включно: 15–18 грудня — 4 дні. */
export function periodLength(startDate: IsoDate, endDate: IsoDate): number {
  return Math.round((toUtcMs(endDate) - toUtcMs(startDate)) / MS_PER_DAY) + 1
}

/** Правила вибору періоду (з налаштувань системи). */
export interface ReservationPeriodRules {
  today: IsoDate
  /** Найдовший період, днів */
  maxDays: number
  /** Найпізніший початок — за стільки днів від сьогодні */
  maxAdvanceDays: number
}

export type PeriodErrorCode = 'END_BEFORE_START' | 'IN_PAST' | 'TOO_FAR' | 'TOO_LONG'

/** Найпізніша дата, з якої можна почати період. */
export function latestStartDate(rules: ReservationPeriodRules): IsoDate {
  return addDays(rules.today, rules.maxAdvanceDays)
}

/**
 * Перевірка періоду за правилами. null — період допустимий.
 * Спільна для календаря (клієнт) і сервісу резервувань (сервер).
 */
export function checkReservationPeriod(
  period: { startDate: IsoDate, endDate: IsoDate },
  rules: ReservationPeriodRules,
): PeriodErrorCode | null {
  if (period.endDate < period.startDate) return 'END_BEFORE_START'
  if (period.startDate < rules.today) return 'IN_PAST'
  if (period.startDate > latestStartDate(rules)) return 'TOO_FAR'
  if (periodLength(period.startDate, period.endDate) > rules.maxDays) return 'TOO_LONG'
  return null
}

/** Тексти помилок періоду для користувача. */
export function periodErrorMessage(code: PeriodErrorCode, rules: Pick<ReservationPeriodRules, 'maxDays' | 'maxAdvanceDays'>): string {
  switch (code) {
    case 'END_BEFORE_START':
      return 'Дата завершення не може бути раніше за дату початку'
    case 'IN_PAST':
      return 'Період не може починатися в минулому'
    case 'TOO_FAR':
      return `Почати період можна не пізніше ніж за ${rules.maxAdvanceDays} дн. від сьогодні`
    case 'TOO_LONG':
      return `Зарезервувати книгу можна щонайбільше на ${rules.maxDays} дн.`
  }
}

const DATE_FORMAT = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const DATE_WITH_YEAR_FORMAT = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** «15 грудня» */
export function formatIsoDate(date: IsoDate, withYear = false): string {
  return (withYear ? DATE_WITH_YEAR_FORMAT : DATE_FORMAT).format(new Date(toUtcMs(date)))
}

/** «15 – 18 грудня 2026» / «15 грудня» для одного дня */
export function formatPeriod(startDate: IsoDate, endDate: IsoDate): string {
  if (startDate === endDate) return formatIsoDate(startDate, true)
  return `${formatIsoDate(startDate)} – ${formatIsoDate(endDate, true)}`
}

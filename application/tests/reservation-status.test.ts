import { describe, expect, it } from 'vitest'
import {
  canTransition,
  RESERVATION_STATUSES,
  type ReservationStatus,
} from '../shared/utils/reservation-status'

// Діаграма статусів з requirements/Iterations.md
const ALLOWED: [ReservationStatus, ReservationStatus][] = [
  ['pending', 'confirmed'],
  ['pending', 'cancelled'],
  ['pending', 'expired'],
  ['confirmed', 'issued'],
  ['confirmed', 'cancelled'],
  ['confirmed', 'expired'],
  ['issued', 'returned'],
]

describe('canTransition', () => {
  const allPairs = RESERVATION_STATUSES.flatMap(from => RESERVATION_STATUSES.map(to => [from, to] as const))

  it.each(allPairs)('%s → %s', (from, to) => {
    const expected = ALLOWED.some(([a, b]) => a === from && b === to)
    expect(canTransition(from, to)).toBe(expected)
  })
})

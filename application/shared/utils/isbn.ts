// ISBN-10 та ISBN-13: нормалізація і перевірка контрольної цифри (FR-15).
// Спільне для схеми книги (клієнт і сервер) та seed.

const ISBN10_LENGTH = 10
const ISBN10_CHECK_MODULUS = 11
/** У ISBN-10 контрольне значення 10 записується літерою X. */
const ISBN10_X = 'X'
const ISBN10_X_VALUE = 10

/** ISBN-13: цифри на парних позиціях множаться на 1, на непарних — на 3. */
const ISBN13_DIGIT_WEIGHTS = [1, 3] as const
const ISBN13_CHECK_MODULUS = 10

const ISBN10_PATTERN = /^\d{9}[\dX]$/
const ISBN13_PATTERN = /^\d{13}$/
/** Роздільники, які люди пишуть в ISBN: «978-617-...», «978 617 ...». */
const ISBN_SEPARATORS = /[\s-]/g

/** Прибирає дефіси й пробіли та переводить x у X: «978-617-12-3456-7» → «9786171234567». */
export function normalizeIsbn(value: string): string {
  return value.replace(ISBN_SEPARATORS, '').toUpperCase()
}

/** Контрольна цифра ISBN-13 для перших 12 цифр. */
export function isbn13CheckDigit(firstTwelveDigits: string): number {
  const weightedSum = [...firstTwelveDigits].reduce(
    (sum, digit, index) => sum + Number(digit) * ISBN13_DIGIT_WEIGHTS[index % ISBN13_DIGIT_WEIGHTS.length]!,
    0,
  )
  return (ISBN13_CHECK_MODULUS - (weightedSum % ISBN13_CHECK_MODULUS)) % ISBN13_CHECK_MODULUS
}

function isValidIsbn13(isbn: string): boolean {
  return ISBN13_PATTERN.test(isbn) && isbn13CheckDigit(isbn.slice(0, -1)) === Number(isbn.at(-1))
}

/** ISBN-10: сума цифр з вагами 10, 9, …, 1 ділиться на 11. */
function isValidIsbn10(isbn: string): boolean {
  if (!ISBN10_PATTERN.test(isbn)) return false
  const weightedSum = [...isbn].reduce((sum, char, index) => {
    const value = char === ISBN10_X ? ISBN10_X_VALUE : Number(char)
    return sum + value * (ISBN10_LENGTH - index)
  }, 0)
  return weightedSum % ISBN10_CHECK_MODULUS === 0
}

/** Перевіряє вже нормалізований ISBN (див. normalizeIsbn). */
export function isValidIsbn(normalizedIsbn: string): boolean {
  return isValidIsbn13(normalizedIsbn) || isValidIsbn10(normalizedIsbn)
}

/** Форми слова для українських числівників: 1 книга, 3 книги, 5 книг (дробові числа — як few) */
export interface PluralForms {
  one: string
  few: string
  many: string
}

const pluralRules = new Intl.PluralRules('uk')

/**
 * Число зі словом у правильній формі.
 * @example pluralize(21, { one: 'книга', few: 'книги', many: 'книг' }) // '21 книга'
 */
export function pluralize(count: number, forms: PluralForms): string {
  const category = pluralRules.select(count)
  const word = category === 'one' ? forms.one : category === 'many' ? forms.many : forms.few
  return `${count} ${word}`
}

export const BOOK_FORMS: PluralForms = { one: 'книга', few: 'книги', many: 'книг' }
export const GENRE_FORMS: PluralForms = { one: 'жанр', few: 'жанри', many: 'жанрів' }

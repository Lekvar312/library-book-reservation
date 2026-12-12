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
  return `${count} ${pluralWord(count, forms)}`
}

/**
 * Лише слово в потрібній формі, без числа: коли число показано окремо.
 * @example pluralWord(4, COPY_FORMS) // 'примірники'
 */
export function pluralWord(count: number, forms: PluralForms): string {
  const category = pluralRules.select(count)
  return category === 'one' ? forms.one : category === 'many' ? forms.many : forms.few
}

export const BOOK_FORMS: PluralForms = { one: 'книга', few: 'книги', many: 'книг' }
export const GENRE_FORMS: PluralForms = { one: 'жанр', few: 'жанри', many: 'жанрів' }
export const COPY_FORMS: PluralForms = { one: 'примірник', few: 'примірники', many: 'примірників' }
export const DAY_FORMS: PluralForms = { one: 'день', few: 'дні', many: 'днів' }

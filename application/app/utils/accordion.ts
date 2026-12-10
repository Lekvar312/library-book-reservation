import type { InjectionKey } from 'vue'

/** Те, що BaseAccordion передає своїм секціям (BaseAccordionItem): хто відкритий і як перемкнути */
export interface AccordionContext {
  isOpen: (id: string) => boolean
  toggle: (id: string) => void
  /** Секція повідомляє про себе при створенні: чи має бути відкрита одразу */
  register: (id: string, defaultOpen: boolean) => void
  unregister: (id: string) => void
}

export const ACCORDION_KEY: InjectionKey<AccordionContext> = Symbol('accordion')

// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'

export default withNuxt({
  rules: {
    // Необов'язкові пропси без значення за замовчуванням — це навмисне undefined
    'vue/require-default-prop': 'off',
  },
})

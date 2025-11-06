module.exports = {
  rules: {}, // required top-level (overrides carry actual rules)
  overrides: [
    {
      files: ['**/*.css'],
      extends: [
        'stylelint-config-standard',
        'stylelint-config-tailwindcss'
      ],
      rules: {
        'at-rule-no-unknown': null,
        'no-descending-specificity': null,
        'color-function-notation': null,
        'selector-class-pattern': null,
        'rule-empty-line-before': null,
        'comment-empty-line-before': null,
        'declaration-block-single-line-max-declarations': null,
        'custom-property-empty-line-before': null,
        'import-notation': null,
        'alpha-value-notation': null,
        'color-hex-length': null,
        'at-rule-empty-line-before': null,
      }
    }
  ],
  ignoreFiles: [
    '**/dist/**',
    '**/build/**'
  ]
}
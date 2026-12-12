import nextVitals from 'eslint-config-next/core-web-vitals'
import tseslint from 'typescript-eslint'

const noComments = {
  create: (context) => ({
    Program: () =>
      context.sourceCode
        .getAllComments()
        .forEach((comment) =>
          context.report({ loc: comment.loc, message: 'Remove this comment.' }),
        ),
  }),
}

export default tseslint.config(
  {
    ignores: [
      'data/**',
      'node_modules/**',
      '.next/**',
      'public/**',
      '.github/modernize/**',
      'next-env.d.ts',
    ],
  },
  ...nextVitals,
  ...tseslint.configs.strict,
  {
    plugins: { local: { rules: { 'no-comments': noComments } } },
    rules: {
      'local/no-comments': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
)

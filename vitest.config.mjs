import { epureVitest } from '@epure/vitest'
import { configDefaults, defineConfig } from 'vitest/config'

// Scenarios are the tests: every `.feature` under `src/design/` runs, with
// its steps in the `Steps.res` beside it. The ones in `src/design/eye/` need a
// graphics card: they are checked by eye in the croquis.
export default defineConfig({
  plugins: [epureVitest()],
  test: {
    include: ['src/design/**/*.feature'],
    exclude: [...configDefaults.exclude, 'src/design/eye/**'],
    // The scenes run minutes of the real engine.
    testTimeout: 60000,
  },
})

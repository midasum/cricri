// The texts of each language. Vite makes a file of each one, with a hash in
// its name: the browser downloads only the language that the page asks for.
// English is in the page itself. After 3 seconds, the texts did not come:
// the page shows English.

const files = import.meta.glob(['./*.json', '!./en.json'], { import: 'default' })

const late = 3000

export const loads = async code => {
  const file = files[`./${code}.json`]
  if (!file) return undefined
  let timer
  try {
    return await Promise.race([
      file(),
      new Promise(done => (timer = setTimeout(() => done(undefined), late))),
    ])
  } catch {
    return undefined
  } finally {
    clearTimeout(timer)
  }
}

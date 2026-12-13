import { groups, starts } from '../scene/values.js'

// The panel of the croquis, made from the values of the scene. A change is kept
// in the browser, and "copy values" gives the changed ones as a text.

const kept = 'cricri.croquis.name'

/** The values now. The wind and the picture read them at each frame. */
export const params = { ...starts }
try {
  const mine = JSON.parse(localStorage.getItem(kept) ?? '{}')
  for (const name of Object.keys(starts)) if (typeof mine[name] === 'number') params[name] = mine[name]
} catch {}

const digits = step => Math.max(0, -Math.floor(Math.log10(step) + 1e-9))
const rows = {}

export const sets = (name, value) => {
  const { input, output, least, most, step } = rows[name]
  params[name] = Math.min(most, Math.max(least, value))
  input.value = String(params[name])
  output.textContent = params[name].toFixed(digits(step))
  output.classList.toggle('changed', Math.abs(params[name] - starts[name]) > step / 2)
  // Only what changed: a new start value then shows on the next visit.
  localStorage.setItem(kept, JSON.stringify(Object.fromEntries(Object.entries(params).filter(([name, value]) => value !== starts[name]))))
}
export const resets = name => sets(name, starts[name])
export const resetsAll = () => Object.keys(starts).forEach(resets)

/** The values that are not the first ones, as a text to send. */
export const told = () => {
  const changed = Object.keys(starts).filter(name => Math.abs(params[name] - starts[name]) > rows[name].step / 2)
  return changed.length === 0 ? 'no change' : changed.map(name => `${name} ${rows[name].output.textContent}`).join(', ')
}

/** Makes the panel: each group folds, and a double click on a row resets it. */
export const panel = into => {
  for (const [title, list] of Object.entries(groups)) {
    const group = document.createElement('details')
    group.open = title !== 'Each shader'
    if (['Mushrooms', 'Grass'].includes(title)) group.className = 'fungus'
    if (title === 'Snow') group.className = 'flakes'
    group.innerHTML = `<summary>${title}</summary>`
    for (const [name, label, least, most, step] of list) {
      const row = document.createElement('label')
      row.innerHTML = `<span>${label}</span><output></output><input type="range" name="${name}" min="${least}" max="${most}" step="${step}">`
      const input = row.querySelector('input'), output = row.querySelector('output')
      rows[name] = { input, output, least, most, step }
      input.addEventListener('input', () => sets(name, Number(input.value)))
      row.addEventListener('dblclick', () => resets(name))
      group.append(row)
    }
    into.append(group)
  }
  for (const name of Object.keys(starts)) sets(name, params[name])
}

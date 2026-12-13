// Croquis: the scene of the name, with a panel for all its values. It is not
// part of the site: vite serves it in development and does not build it.

import { stage } from '../scene/stage.js'
import { panel, params, resets, resetsAll, sets, told } from './params.js'

const canvas = document.querySelector('canvas')
const form = document.querySelector('form')
const named = document.querySelector('.named')

const asked = new URLSearchParams(location.search)
form.name.value = asked.get('name') ?? 'ALISA ET LOU'
form.letters.value = asked.get('letters') ?? 'small'
form.what.value = asked.get('what') ?? 'mushrooms'
form.sky.value = asked.get('sky') ?? 'turns'
panel(document.querySelector('.groups'))

const scene = await stage(canvas, params, {
  sky: () => form.sky.value,
  pace: () => Number(form.pace.value),
  sets,
  resets,
  each: ({ time, weight, fps, there }) => {
    form.clock.textContent = `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')} · ${weight.toFixed(2)} g · ${Math.round(fps)} fps`
    // The name in text, when all the things are there.
    named.classList.toggle('shown', there)
    document.body.classList.toggle('snowy', form.sky.value !== 'rain')
  },
})
window.stage = scene

const opens = () => {
  const name = form.name.value.trim() || 'Léa'
  scene.opens(name, { what: form.what.value, letters: form.letters.value })
  named.textContent = name
  named.classList.remove('shown')
  document.body.classList.toggle('mushrooms', form.what.value !== 'cubes')
}

form.addEventListener('submit', event => { event.preventDefault(); opens() })
for (const name of ['name', 'letters', 'what']) form[name].addEventListener('change', opens)
document.querySelector('.reset').addEventListener('click', resetsAll)
document.querySelector('.copy').addEventListener('click', async event => {
  const button = event.currentTarget, text = told()
  try { await navigator.clipboard.writeText(text) } catch { prompt('The values', text) }
  button.textContent = 'copied'
  setTimeout(() => (button.textContent = 'copy values'), 1200)
})
const toggle = document.querySelector('.toggle')
const folds = open => {
  document.body.classList.toggle('folded', !open)
  toggle.setAttribute('aria-expanded', String(open))
}
toggle.addEventListener('click', () => folds(document.body.classList.contains('folded')))
folds(innerWidth > 700)
opens()

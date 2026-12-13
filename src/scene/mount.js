// The door of the site to the scene. The scene and its engine load only when a
// page asks for them, in a file of their own, so the first page comes fast. The
// page gets a handle at once: a name given before the scene is ready waits.

/** A click makes a tornado, and two fingers move the view, when the canvas
 * takes the pointer: the page decides it with its style. `onThere()`: all the things of the name are there. `onFail()`: the browser
 * cannot draw the scene. */
export const mount = (canvas, { onThere = () => {}, onFail = () => {} } = {}) => {
  let scene = null, name = '', ended = false, there = false
  // The gift in 3D: "none", "closed", "opening" or "open". When it has just
  // opened, the name waits for the spores: it grows 6 seconds after the last one
  // lands, and at most 18 seconds after the opening.
  let gift = 'none', onOpened = () => {}, fresh = false, down = false
  const lands = () => {
    down = true
    scene?.starts(6)
  }
  // `before` is the gift that the scene shows now: a closed box opens as it is.
  const wraps = before => {
    const opened = () => { fresh = true; down = false; onOpened() }
    try {
      if (gift === 'none') scene.gift.hides()
      if (gift === 'closed' || (gift === 'opening' && before !== 'closed')) scene.gift.shows()
      if (gift === 'opening') scene.gift.opens(opened, lands)
    } catch (error) {
      // The gift cannot break: the page goes on, and the name grows.
      console.error('the gift cannot open', error)
      if (gift === 'opening') opened()
    }
  }
  const grows = () => {
    scene.opens(name, { after: fresh && name ? (down ? 6 : 18) : 0 })
    fresh = false
  }
  Promise.all([import('./stage.js'), import('./values.js')])
    .then(([{ stage }, { starts }]) =>
      stage(canvas, { ...starts }, {
        hands: true,
        // It rains on the empty floor; after the opening, the rain becomes snow.
        sky: () => (name ? 'turns' : 'rain'),
        each: status => {
          if (status.there && !there) onThere()
          there = status.there
        },
      }),
    )
    .then(made => {
      if (ended) return made.ends()
      scene = made
      // For a test in the console.
      canvas.stage = made
      wraps('none')
      if (name) grows()
    })
    .catch(error => {
      console.error('the scene cannot draw', error)
      if (!ended) onFail()
    })
  return {
    /** Opens a name, or the empty floor with "". */
    opens: next => {
      if (next === name) return
      name = next
      there = false
      if (scene) grows()
    },
    /** The gift: "none", "closed", "opening" or "open". `opened()` is called when
     * its lid flies off. */
    wraps: (next, opened) => {
      onOpened = opened
      if (next === gift) return
      // From "open" to "opening": the gift comes back, closed, and opens again.
      const before = gift
      gift = next
      if (scene) wraps(before)
    },
    ends: () => {
      ended = true
      scene?.ends()
    },
  }
}

# Version 2: the name in cubes

## Intention

The gift opens. Then small cubes grow on the floor and write the name, as
pixels. Each cube glows a little in the dark, and colors
move slowly inside it, as if it were alive.

Then there is wind, always and everywhere, but very little. Each cube slides
by a hair from time to time, and turns a little. It gets lighter with time. The name becomes old: a person
who waits some minutes sees it go away. There is no gust and no big event. At
the end, a cube leaves the floor for a moment, from time to time.

A drag tilts the floor, to read the name from above or from the side. The mouse
pushes the cubes when it passes over them, as a short burst of wind.

The croquis `src/croquis/name.html` is the model of the screen. The first
drawing, [wireframes/cubes.svg](wireframes/cubes.svg), still has the sun.

## Fixtures

`src/design/Pixels.feature`, `Wind.feature`, `Cubes.feature`,
`Mushrooms.feature` and `Poke.feature`.

## Technical decisions

### Each cube has one of the 8 inner colors, at random

Anna's choice, 2026-12-12. The 8 fields of the croquis are in one shader, and
each cube holds the number of its field and a time of its own: two cubes of
one kind never look the same.

The speed is 1.75, the zoom 1.19 and the warp 1.46, in the units of the
croquis (Anna, 2026-12-13). The light that passes has a zoom of 1.40 and a
speed of 1.55.

A cube is mostly dark (Anna, 2026-12-12). Its inner color shows only where a
slow light passes through the cube, and each cube has a light of its own. The
part in the dark is 0.54, from 0 to 1 (Anna, 2026-12-13). The lines of a cube stay visible in the
dark, so the name is easy to read when the lights are low.

The fields seen in depth take fewer steps than in the first croquis, because
the cubes are small.

### Box3D, with `box3d.js`

The engine takes a force on one cube at one point, which is all that the wind
needs. Its file is 311 kB compressed, and it loads while the closed gift waits.

Refused: Rapier 3D, which Anna knows in 2D from epure. Its file is 1.1 MB.
Refused: `box3d-wasm`, the same engine in 206 kB. It has no types, and the
croquis did not test it.

The croquis `src/croquis/name.html` measured it, with "Patrick-Emmanuel": a
step takes 0.1 ms for 127 cubes and 0.5 ms for 566.

The cubes never sleep. With sleep, the engine stopped with a memory error in 3
runs of 41, when the wind woke a cube. Without sleep, it did not stop in 441
runs, with the first wind. If the engine stops all the same, the cubes stay
where they are and the page goes on.

Costs: the package is young (0.1.1). The version is fixed, and the engine is
behind a small module, so another one can replace it.

### The cubes grow by the wind, in the snow

Each cube grows on the floor, from a point to its full size, as a mushroom
(Anna, 2026-12-12). It swells when the air moves at its place, and waits when
it is calm. The field is made as the one of the wind, but slower, so close
cubes grow together and the growth goes over the name in waves. All the cubes
are there after 20 seconds (Anna, 2026-12-13). The start of each cube follows
a slow field on the floor too (Anna, 2026-12-13): close cubes start together.
The waves start at once, and the last one at 12 seconds. A cube grows in 3 to
7 seconds. Refused: a start drawn at random for each cube alone. It was larger
than the effect of the field, so no wave went over the name.

Rain falls while they grow, on a wet floor that reflects more. Then the rain
slowly becomes snow (Anna, 2026-12-13): from 8 seconds, some drops are flakes,
then more, and after 45 more seconds all are flakes. A flake flutters as it falls, more slowly than a drop of rain, so
the wind takes it farther. Where it lands, it melts on the water and makes a
very small wave. The snow does not get weaker: it falls all the time. The snow
feels the wind of the cubes: each flake leans with the air at its place, so
gusts go through the snow. The place of each flake comes from its number and
the time, so nothing is kept.

Real snow is not a perfect star (Anna, 2026-12-13, from a photo of real
flakes). Each flake gets a kind at random: a clump of many short broken
crystals around a soft core (6 in 10), a lumpy ball of frost (2 in 10), a
broken star with arms of different lengths (1 in 10), or a needle, alone or in
a cross (1 in 10). No two are the same, and their sizes are very different. A
few points of each flake glint for a moment, as ice does. A flake turns slowly
and looks thinner when it rocks. A flake near the eye is out of focus: larger,
softer and weaker.

Refused: perfect stars with six arms, which looked like paper cuttings. Refused
too: thick stars with facets, for the same reason.

Each flake is drawn on one square that faces the eye, and the shader draws its
form. One pass computes the place and the turn of all the flakes into a
texture of floats. A card that cannot draw floats computes it at each corner.
The croquis shows the frames in a second, to check the speed on a telephone.

The croquis also gives only rain or only snow (`sky` in the panel).

Refused: a flight from the gift to the floor. Refused too: cubes of full size
that come up through the floor, "like zombies", and a growth by separate steps.

### The floor is a thin layer of water

A grid of 512 × 512 heights on the graphics card follows the equation of waves.
Each drop that lands makes a hole in it. The waves spread, cross and fade. The
cubes under the floor are drawn in a picture of their own, and the slope of the
water bends this picture, the lines of the floor and the light (Anna,
2026-12-12).

The cubes do not touch the water: they make no waves, and the waves go through
them. A browser that cannot draw on a grid of heights gets a flat floor.

Refused: a fixed sine on the reflection, which had no link with the rain.
Refused too: one sine for each drop, added up at each pixel. It costs more with
each drop, and the grid costs the same for all of them.

### The site shows the name in mushrooms

Anna's choice for the site, 2026-12-13: mushrooms only, with the grass, and
rain that becomes snow. The croquis keeps the cubes and the mix.

### The flow of the site

- The setup page: the floor with rain and grass behind the form.
- The closed gift: the same box as on the page, in 3D, on the water (Anna,
  2026-12-13), with 180 balls of spores in it. The scene and its engine load
  while the gift waits.
- A click anywhere throws the box, as a person would do it (Anna,
  2026-12-13): it swings back with the wind to take a run-up, then goes up
  and against the wind, in 1.1 seconds. The moves are sine curves. At the end
  of the gesture, pouf: the box is gone, and the spores fly out, gently. They
  are balls in the engine: the air holds them and the wind of the scene brings
  them back, so they land around the middle, where the name grows, between 4
  and 10 seconds after the click. Each spore leaves a little differently, so
  they spread wide (Anna, 2026-12-13): half of them land at less than 4.5 from
  the middle, and 8 in 10 at less than 7. A spore that touches the water goes out in a
  flash of its color, a ring that spreads, with a small wave.
- The throw is aimed by simulation. While the box waits, the gift throws 120
  spores three times in a world of its own, with the wind of the scene, one
  round at each frame. Each round gives the drift of the spores from where
  they leave the box; the next throw goes that far the other way. With each
  wind, the middle of the landings is then at about 1 from the middle of the
  floor. A round takes 30 to 60 ms.

  Refused: a box that breaks in pieces (a Voronoi fracture), and a lid that
  flies off. The pieces made the animation slow. Refused too: a box that
  opens where it stands. The wind carried the spores far from the name.
- The mushrooms start to grow where the spores fell (Anna, 2026-12-13). Each
  spore that touches the water warms the mushrooms near it: a gaussian of
  radius 2. A mushroom that is warm enough (2.5) starts to grow at once. The
  others start 6 seconds after the last spore lands, and at most 18 seconds
  after the click. The heat gives only the start: each mushroom then grows as
  in the croquis, in 20 seconds (Anna, 2026-12-13). The age of the name goes
  on with no jump; the late start is a time of its own. With "Alisa", 40 mushrooms of 47 start with the spores, 4
  to 6 seconds after the click. The rain slowly becomes snow. The eye
  moves softly from the box to the name. The grass of the floor stays until
  the mushrooms start; then it shrinks away in 6 seconds, and new grass grows
  around the name. When all the mushrooms are there, the name comes as text at
  the bottom right.
- At the bottom left of the open gift: "See as text" (or "See in 3D") and
  "Make my own" (Anna, 2026-12-13). The look is in the path of the address:
  "See as text" loads the same gift again in the page "/text/" (the same
  "#…"), and "See in 3D" loads it again at "/". "Make my own" always opens
  the setup page at "/", never at "/text/" (Anna, 2026-12-13).
- The setup page has the 3D background only at "/". A link at its bottom
  left removes the background ("/text/"), or shows it again ("/").
- On a telephone (a screen narrower than 700 pixels), the cubes were 2 to 3
  times smaller than on a computer (Anna, 2026-12-13). Thus, while the
  mushrooms grow, the eye comes slowly 2.5 times nearer, in 18 seconds (25
  until Anna asked for a little faster, 2026-12-14), slow at the start and
  at the end. 4 seconds before all the mushrooms are there (Anna,
  2026-12-14), the name lights up on the floor in front of them, in cyan,
  just under the water, as the lines of the floor, in 3 seconds. It takes the
  place of the name in text at the bottom right. A pinch or a double tap
  stops the eye on its way. Refused: one word on each line, the telephone
  sideways, and all of the screen for the name: each one gave less than 30 %
  more.
- On a computer too, the name lights up in the water (Anna, 2026-12-14, note
  53). It is 40 % of the width of the screen. In the view of the full name,
  only about 20 % of the screen height is left under the mushrooms. So while
  they grow, the eye looks a little lower, and moves to the distance that
  shows the mushrooms and the name on the floor together. It is about the
  same distance (0.94 times at 1440 × 900): the lower aim gives the room.
  Refused: a small name with no move of the eye (it fits only at about 15 %
  of the width), and the name behind the mushrooms (they hide its letters).
- The links of a draw are always at "/", never at "/text/": each person sees
  the 3D first, and chooses their own look.
- The build makes "text/index.html" from "index.html", with the same social
  preview. GitHub Pages sends "/text" to "/text/", with the same "#…".
- No WebGL2, no WebAssembly, less motion, or a scene that fails: the text
  look, with no link to the 3D.

The tornado and the two fingers work only on the open gift. On the setup page
and on the closed gift, the scene takes no pointer.

### The scene is JavaScript, behind one door

`src/scene/gift.js` holds the box and the spores, in a world of the engine of
their own. `src/scene` holds the scene: plain JavaScript, with its shaders, shared by the
site and the croquis. `src/scene/mount.js` is its door: the page gets a handle
at once, and the scene loads in a file of its own (380 kB compressed, with the
engine). `Stage.res` is the React component around it. The values are in
`src/scene/values.js`: the croquis makes its panel from them, and the site
takes their start values.

The page model keeps the look (`Deep` or `Flat`), whether the other look can be
asked, and when the mushrooms are there. `Gift.feature` tests them.

### Cubes and mushrooms, mixed

Each pixel is a cube or a mushroom, at random, half and half (Anna,
2026-12-13). They are in one world of Box3D, so a cap that the wind takes hits
the cubes. The grass grows around the name when it has mushrooms. `what` in
the panel also gives only cubes or only mushrooms.

Each pixel is a mushroom. The stem comes up first, then the cap opens. The cap
is dark, with one of the 8 inner colors, points on it, an edge of light, and
gills that shine under it. No two have the same form. The width of a cap is
random by ± 20 % (Anna, 2026-12-13), and one change follows the width: the
widest cap is flat, on a stem of the normal length; the narrowest cap is high
and pointed, on a stem 22 % longer.

A mushroom has a root, so it does not slide. The wind bends its stem, which
springs back. When the weight goes down, the pull of the wind becomes stronger
than the hold of the cap. The cap comes off and is then a body in Box3D, as a
cube is. Its stem stays, with a point, and the wind still bends it (Anna,
2026-12-13). The caps age 2 times faster than the cubes (Anna, 2026-12-13):
their weight is the weight of the cubes at a time 2 times later. Half of them
have left at about 23 seconds, all of them at about 40 seconds, and they are
far from their stems at about 60 seconds.

Grass grows around the name, in tufts. No blade stands on a letter, and a blade
near a letter is short. The wind that pushes the rain bends the grass too.

Refused: plants with leaves, because the leaves cover the letters.

### The wind is a random force on each cube

Anna's way, from an earlier animation, 2026-12-12. At the start the wind takes
one direction at random. About 4 times a second, each cube gets a new force,
gaussian around that direction. The unit is the grip of the floor, so most
forces do nothing. Some cubes are lighter than others, so they do not go away
together.

A part of the force comes from a field on the floor: two close cubes get
almost the same. The other part is the cube's own.

The spot that the wind touches is gaussian around the center of mass of the
cube, and never out of the cube: a cube turns a little and does not spiral
(Anna, 2026-12-12).

The wind stays the same, and the weight of the cubes goes down (Anna,
2026-12-12): from 2 times the normal weight (Anna, 2026-12-13), when they are
glued to the floor, to a quarter of it after 75 seconds. The name is easy to read for about 40
seconds. Then the cubes slide, and most have left the screen after 80 seconds.

The wind also goes up and down a little. While a cube is heavy, this does
nothing. When it is light, a push up is at times stronger than its weight, and
it leaves the floor for a moment.

Refused: a force that grows with time. The cubes were pushed away, and did not
come loose.

A cube stands on four small feet, each with a friction of its own. Box3D has
one friction for a full face, apart for the sliding and for the turning: a
cube that slid did not turn, and it did not look natural. With the feet, the
floor turns the cubes, one way or the other.

Only the wind, the mass and the friction move a cube. Refused, after a test: a
brake on the rotation, and a limit of speed. The cubes did not move as physics
says any more.

The croquis has a panel with all the values. The values that Anna chooses
there are the ones of the site.

Refused: gusts that cross the floor, the first croquis. Nothing moved, then
one big event broke one place of the name.

### A click or a tap makes a tornado

The mouse and the finger cannot take a thing (Anna, 2026-12-12). Where a click
or a tap touches, a tornado starts (Anna, 2026-12-13). It follows the pointer
while the button or the finger stays down, and it grows: wider and stronger,
up to a most. When the button or the finger leaves, the tornado stays where it
is and calms down: it loses the same part of its force in each second, much
at first and then less and less, and it is gone after 6 seconds (Anna,
2026-12-13).
The air turns around its eye, and goes a little in and up. It turns fastest at
the edge of the eye. When the things are heavy, the tornado is stronger by the
same weight, so that it moves them at each moment.

A cube slides, turns, and leaves the floor when the tornado is strong. A
mushroom bends and springs back, and its cap comes off when the tornado is
stronger than its hold. The grass turns around the eye and whips. The flakes
that fall turn around the eye too, faster near it, and go in and up (Anna,
2026-12-13). The longer the tornado lasts, the more they have turned. When it
calms down, they slowly go back to their own ways. The flakes on the floor do
not move.

Two fingers turn and tilt the view: on a telephone, and on a trackpad. A pinch,
or the wheel with the control key, moves the eye nearer or farther. The eye
comes up to 5 times nearer than the distance that shows the full name, toward
the place between the two fingers, or under the pointer: that place stays
under them, as on a map (Anna, 2026-12-13). A double click or a double tap
puts the view back, with the full name. Refused: an eye that never comes
nearer than the full name. It could not show a letter from near.

The cubes do not feel the tornado while they grow, because they do not feel the
wind yet.

Refused: a poke when the mouse moves with no click, because it confused
children. Refused too: a drag with the mouse that turns the view, and a wave on
the water at a tap: it did not look good (Anna, 2026-12-13).

### The eye looks from the side, at 41 degrees

Anna's angle, 2026-12-13: 41 degrees, turned by -18 degrees. Two fingers
change it. The eye is at
the distance that shows the full name between the words.

### There is no sun and no sky, only the floor

The floor is one plane that goes into the dark, with a pool of light around
the name (Anna, 2026-12-12). Its lines have a width on the floor, not on the
screen, and the camera is the one of the cubes: a row of cubes on a line stays
on it into the far distance.

Refused: the sun on the horizon of the first version. From above, the true
horizon is out of the screen, so the sun needed a false one, and the lines did
not agree with the cubes.

### The values are Anna's, from the panel of the croquis

`src/croquis/params.js` holds them, and the site takes them from there.

### WebGL2, with no library

The scene is one cube drawn many times, and a floor. The croquis has most of
this code already.

Refused: Three.js. It is a large library for one shape.

### A font of pixels, drawn on a hidden canvas

The cubes write the name in capitals, with its accents (Anna, 2026-12-13): a
name in capitals is easier to read in cubes. The name in text keeps the case
that the giver wrote.

The font is Tiny5, 5 squares high, with large cubes (Anna, 2026-12-12). It has
a free license (OFL) and the accents. A letter that the font does not have
comes from the font of the system.

Refused: Jersey 10, 10 squares high. A long name is easier to read, but its
cubes are too small on a telephone to show their inner color.

A name of 10 letters or more is on two lines, on a wide screen too: one long
line is deformed at its sides.

### The name in text, when the cubes are there

When all the cubes and mushrooms are there, the name comes as text too, for a
screen reader (Anna, 2026-12-13). Since 2026-12-14, the name in the water
takes its place on the screen, on a telephone and on a computer. A person
who cannot read the cubes still knows to whom they give.

### The present version stays, as the second way

A browser that cannot draw the cubes shows the name as it does today. The name
is also in the page as text for a screen reader, when the gift is open.

## Steps

1. **Scene module**: the scene moves from the croquis to `src/scene`. Done.
2. **Page and look**: `Gift.feature` and `Language.feature` pass. Done.
3. **Flow in the site**: the setup page, the closed gift, the opening, the
   name, the button. Done; Anna checks it in the browser.
4. **Steps of the scene fixtures**: `Pixels`, `Wind`, `Mushrooms`, `Cubes` and
   `Poke` pass in Node, with the real engine.
5. **Check on a telephone**, then commit and push.

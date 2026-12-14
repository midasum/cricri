# cricri: design

## Intention

A group of people gives presents for an event. Each person gives one present
to one other person, and only the giver knows to whom.

The organizer writes the event, the amount, its currency and the names. The site makes the
draw and gives one link for each person. The person opens the link, clicks on
a gift, and an animation shows the name and the amount.

There is no account, no server and no saved data. The link holds all.

The pages are in 17 languages. A selector on the setup page changes the
language, and the browser keeps the choice.

Not in the first version: pairs that must not draw each other, sending the
links by email.

The screens are in the wireframes accepted on 2026-12-12; the animation is in
[wireframes/reveal.svg](wireframes/reveal.svg).

## Fixtures

The scenarios in `src/design/*.feature` are the fixtures and the tests:
`Setup`, `Draw`, `Link`, `Gift` and `Language`.

## Technical decisions

### ReScript, React and tilia, as in maia

The same versions as maia: ReScript 12, React 19, tilia 6, Vite 7, vitest 3
and `@epure/vitest`. Each feature is one `carve`. ReScript and tilia are
Anna's choice, 2026-12-12.

### A static site, with the gift after the "#"

A browser never sends the part after the `#` to a server. So the host of the
site, and the preview of a chat application, see no gift.

Refused: a server with a database. It must be hosted, kept up and emptied.

Costs: a lost link cannot be made again. The organizer makes a new draw.

### AES-GCM, with a new key in each link

The browser's Web Crypto encrypts the gift. The link is
`#` + base64url(version, key, encrypted gift). A damaged link fails the check
of AES-GCM, so the page can say so. A key is used one time only, so the nonce
is fixed and is not in the link. The version byte lets a later site read old
links.

All the gifts of a draw are filled to the same length before the encryption.
If not, a short link would tell of a short name.

Refused: one key in the code of the site. It protects no better, and a change
of the key breaks each old link.

Costs: the key is in the link, so the link is the secret. A person who has the
link can open it, and the organizer has them all. Web Crypto needs https, or
localhost.

### The draw is one circle

The names are shuffled with `crypto.getRandomValues`, and each person gives to
the next. One pass is always correct: no person draws themselves.

Refused: a new shuffle until no person draws themselves. It can make closed
pairs, where two persons give to each other.

Costs: with 3 people, a person who knows their own draw can find the two
others. This is true for each correct draw of 3.

### Services for what is outside

`Dice` (the shuffle), `Seal` (the encryption), `Clipboard`, `Address` (the part
after the `#`), `Motion` (less motion), `Texts` (the files of the languages)
and `Store` (the kept language) are given to the features. The tests give
their own, but use the real `Seal` and the real files.

### One file for each language, loaded by Vite

Decided by Anna on 2026-12-14 (notes 48 to 52). The texts are in
`src/lang/<code>.json`. `import.meta.glob` makes each file a separate chunk,
with a hash in its name: the browser downloads only the language of the page,
and a cache never keeps an old copy. English is in the main bundle: it is the
fallback for a missing text, or for a file that does not come in 3 seconds.
The page shows when its texts are there: no English flash.

The order of the browser's languages decides, after a kept choice. `no` and
`nn` give Norwegian Bokmål, each `zh` gives Simplified Chinese, each `pt`
gives Brazilian Portuguese. Arabic turns the page as a mirror (`dir="rtl"`):
the stylesheet uses start and end, not left and right. The 3D scene does not
turn.

Refused: files in `public/lang/`, read with `fetch`. Their names have no
hash, so a cache can keep an old copy.

Costs: the translations other than English and French are not checked by a
person who speaks the language.

### The currency is a text of the organizer

Decided by Anna on 2026-12-14 (note 51). The field is empty at the start and
is optional. The gift holds it after the maximum, and the page shows it after
the amount. A link made before the field has 5 values: it shows "CHF". The
version byte stays 1.

### The animation is CSS, with no library

The gift is an SVG. CSS moves it, and the confetti are small elements. With
"reduce motion" in the system, the name shows immediately.

## Steps

1. **Prepare the project**: package.json, ReScript, Vite, vitest, `pnpm dev`.
2. **Draw and link**: `Draw.feature` and `Link.feature` pass.
3. **Setup page**: `Setup.feature` and `Language.feature` pass.
4. **Gift page**: `Gift.feature` passes, then the animation.
5. **Check in a browser**: the full path, on a telephone size too, in
   English, French, Japanese, Ukrainian, German (long words) and Arabic.
6. **Publish**: Anna chooses the host and the address.

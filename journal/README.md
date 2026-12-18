# Trip Journal

A diary-style travel journal: a paper cover, a list of days, and one entry per day with a date stamp, place, people and taped polaroid photos that open in a lightbox. Mobile-first, light and dark.

- Plain HTML, CSS and JS, no build step: open `index.html`
- Live at `/exp/journal/` on this repo's GitHub Pages site

## Adding a day

1. Put the day's photos in `photos/day-N/` (JPEG, about 1600px on the long side, location data stripped).
2. Copy `entries/day-0.js` to `entries/day-N.js` and fill it in.
3. Add `'day-N'` to the `entries` list in `trip.js`.

Entry blocks: `{ text }` (blank line = new paragraph, `*italic*`, `**bold**`), `{ photo, caption }` (add `wide: true` for full width), `{ pair: [photo, photo] }`, `{ gallery: [photos] }`, `{ quote, by }`, `{ note }`.

## Comments

Each day ends with a small note box: name, note, **Add note**. No sign-in.

- A note is sent to a Google Form owned by the author (set in `trip.js` under `comments`).
- The reader sees their own note on the page straight away.
- Notes are retold in the journal's voice and published in `comments/notes.json`
  (rules in `comments/RETELLING.md`). Everyone sees the retold version, marked
  "retold by the journal".
- Five notes per day. After five, the box closes for that day.
- To turn comments off, remove `comments` from `trip.js`.

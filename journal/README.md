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

Each day shows up to 5 notes from readers, drawn in the journal's own style. They are stored as comments on a GitHub issue in this repo titled `journal day-N` with the label `journal-comments`, and read through the public GitHub API. Readers post with the "Add your note" button, which opens that issue on GitHub. The workflow `.github/workflows/journal-comments.yml` creates the issue for each new entry and locks it after the fifth comment. Set an entry's `commentPrompt` to change the heading; remove `comments` from `trip.js` to turn comments off.

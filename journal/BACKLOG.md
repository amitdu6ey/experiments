# Journal backlog

Work list for the journal agent (scheduled run or the laptop session). Rules:

- Take the **top open item** that isn't blocked. One item per run. Small, self-contained.
- Work on branch `journal`. An item is done only when its **Done when** check passes.
  Tick it, move it to Done with the date, and note anything learned.
- When fewer than 5 open items are left, add new ideas at the bottom (look, speed,
  accessibility, phone use), each with its own Done when check.
- Never write diary entries, captions or stories from here. Those come only from Amit's
  own photos and words. Never add tracking, ads or anything that collects readers' data.
- Items marked **Blocked on Amit** wait for his yes, an account or a key. Skip them.
- Keep the site working with no build step: plain HTML, CSS and JS, opened as is.

## P1 · New look (needs nothing from Amit)

1. [ ] **Tab title shows plain text.** `document.title` strips `*` markup.
   Done when: the browser tab reads "The Trip Journal".
2. [ ] **Cover redesign.** Full-width cover photo (first day's cover, else a paper texture),
   trip title in Fraunces, dates and "with Abhi" under it, gentle scroll cue.
   Done when: cover looks right at 375px, 768px and 1440px wide, light and dark.
3. [ ] **Day cards in the contents list.** Each day shows its cover photo thumbnail,
   day number stamp, title and place.
   Done when: every entry has a card, cards link to the day, no layout shift on load.
4. [ ] **Reading layout.** Body text 18–20px Newsreader, 65–70 character lines,
   more space between blocks, photo captions in Caveat under each photo.
   Done when: a day reads comfortably on a phone without zooming.
5. [ ] **Photo pair and gallery polish.** Pairs sit side by side on wide screens and stack
   on phones; galleries use a tidy masonry grid; washi tape only on single photos.
   Done when: day-1 pair and any gallery look clean at all three widths.
6. [ ] **Lightbox on phones.** Swipe left/right, swipe down to close, keyboard arrows and
   Esc on desktop, caption under the photo, counter "2 of 4".
   Done when: all of these work in Chrome desktop and a phone-size window.
7. [ ] **Day navigation.** Sticky slim bar with "Day 1 of N", previous/next day buttons,
   and the reading progress line.
   Done when: moving between days needs no scrolling back to the top.
8. [ ] **Dark mode pass.** Check every colour pair for contrast (4.5:1 for text).
   Done when: no text below 4.5:1 in either theme.
9. [ ] **Note box polish.** Character counter (600 max), soft "Added" animation, Add
   button disabled while empty, friendly "Notes closed" state after five.
   Done when: all states checked with node stub tests and in the browser.
10. [ ] **Empty-day state.** A day with only text and no photo still looks finished
    (decorative divider, stamp).
    Done when: a test entry with no photos renders well.

## P2 · Speed and reliability

11. [ ] **Lazy-load photos** below the first screen (`loading="lazy"`, width/height set).
    Done when: first screen loads only the cover and visible photos.
12. [ ] **Thumbnails.** Make 600px copies of each photo for cards and pairs; full size
    only in the lightbox. Strip EXIF on every copy.
    Done when: page weight on first load drops by at least half.
13. [ ] **Preload fonts** and use `font-display: swap`.
    Done when: no invisible text while fonts load.
14. [ ] **Error-proof loading.** If an entry file fails, show the rest and a small
    "this day didn't load" note.
    Done when: renaming one entry file in a test still shows the other days.
15. [ ] **Automated render test.** A node script that loads every entry with DOM stubs and
    fails on errors; run it before each commit.
    Done when: `node journal/test/render.js` passes and is documented in the README.
16. [ ] **Version bump helper.** One place for the asset version so browsers fetch new files.
    Done when: changing `VERSION` updates every script and style URL.

## P3 · Nice to have

17. [ ] **Share a day.** Button that copies the day's link (`#day-1`) and shows "Link copied".
18. [ ] **Trip map strip.** Simple drawn line of places named in entries (no live location,
    no map service that tracks readers).
19. [ ] **Print / save as PDF.** Print stylesheet: one day per page, photos kept, no buttons.
20. [ ] **Trip stats footer.** Days written, photos, notes from friends.
21. [ ] **Open Graph tags.** Title, description and cover image so links preview nicely
    in WhatsApp.
22. [ ] **Accessibility pass.** Alt text on every photo (from captions), focus rings,
    skip-to-content link, buttons reachable by keyboard.
23. [ ] **README refresh.** How to add a day, photos, notes, and how the backlog works.

## Blocked on Amit (laptop worker: GitHub and Docker only, no sign-ups)

The public site stays on GitHub Pages. The laptop runs a small Docker container that
works through this backlog and pushes to the `journal` branch on GitHub. Readers never
connect to the laptop.

24. [ ] **Install Docker Desktop with WSL 2** on DESKTOP-CC93U2N. *Needs his yes.*
25. [ ] **GitHub access for the worker.** A fine-grained GitHub token limited to
    amitdu6ey/experiments (contents: read and write), which he creates in GitHub settings
    and types into the laptop himself. *His to create.*
26. [ ] **Worker container.** Small image (git, node, Claude Code) with the repo cloned
    inside; runs one backlog item per cycle, runs the render test, commits and pushes to
    `journal`. Uses his existing Claude sign-in on the laptop, so it counts toward his plan's
    usage. Done when: the container restarts on its own after a reboot and pushes a test
    commit. *Depends on 24 and 25.*
27. [ ] **Going live without asking.** Whether finished items publish to the public site
    straight away, or wait on `journal` for his OK. *His call.*

Can't be done within this limit: readers reaching the laptop directly (for example
notes appearing for everyone the instant they're added). That needs a tunnel service or
opening a port on his home router. Notes keep going through the Google Form he already has,
retold by the hourly scheduled run.

## Done

- [x] No-login note box (name, note, Add), retold notes, 5 per day (Dec 18)
- [x] Asset version numbers so browsers load the new page (Dec 18)

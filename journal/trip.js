/* Trip settings. To add a day: create entries/<name>.js and add <name> to the list below. */
Journal.trip({
  kicker: 'two friends, one trip',
  title: 'The Trip *Journal*',
  subtitle: 'Days, food and photos from the road, with Abhi.',
  dates: '',                 // e.g. '20 – 27 Dec 2026'
  author: 'Amit',
  cover: null,               // e.g. { src: 'photos/day-1/cover.jpg' } — no photo = paper cover
  comments: { repo: 'amitdu6ey/experiments', prefix: 'journal' },   // utterances; remove to turn comments off
  footer: 'Written day by day. Photos are ours.',
  entries: [
    'day-0',
    'day-1'
  ]
});

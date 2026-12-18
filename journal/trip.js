/* Trip settings. To add a day: create entries/<name>.js and add <name> to the list below. */
Journal.trip({
  kicker: 'two friends, one trip',
  title: 'The Trip *Journal*',
  subtitle: 'Days, food and photos from the road, with Abhi.',
  dates: '',                 // e.g. '20 – 27 Dec 2026'
  author: 'Amit',
  cover: null,               // e.g. { src: 'photos/day-1/cover.jpg' } — no photo = paper cover
  comments: {               // reader notes; remove to turn off
    form: 'https://docs.google.com/forms/d/e/1FAIpQLSdzEwOMVw7XjGpA97SwpOeq0iXC8lQTKvJCvVn0dFlP8dfSBw/formResponse',
    fields: { day: 'entry.1337804858', name: 'entry.558382547', note: 'entry.1616134954' }
  },
  footer: 'Written day by day. Photos are ours.',
  entries: [
    'day-0',
    'day-1'
  ]
});

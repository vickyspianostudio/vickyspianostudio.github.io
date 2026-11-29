/* =====================================================================
   SITE DATA — this is the only file you edit to add a new lesson.
   To add a lesson: upload the .html file into the course folder,
   then add one entry to that course's "lessons" list below.
   ===================================================================== */

window.SITE = {
  name: "Vicky's Piano Studio",
  tagline: "Interactive course materials for piano and music theory students.",
  initial: "V",
  email: "vickyspianostudio@gmail.com"
};

window.GROUPS = [
  { id: "ABRSM", title: "ABRSM", note: "Theory exams of the Associated Board of the Royal Schools of Music" },
  { id: "CM", title: "CM · Certificate of Merit", note: "MTAC Certificate of Merit theory, by level" }
];

window.COURSES = [
  {
    id: "abrsm-theory",
    group: "ABRSM",
    title: "ABRSM Music Theory Levels 1 to 5",
    summary: "A 16-week visual course for students preparing for ABRSM theory exams. Every week lets you see it, hear it and try it, and ends with an 18-question quiz.",
    folder: "courses/abrsm-theory/",
    weeks: [
      "Basic rhythm and extreme time values",
      "Notation rules, triplets and compound time",
      "Complex metres, advanced triplets and rewriting",
      "The stave, treble/bass clefs and ledger lines",
      "C clefs, enharmonic equivalents and transposing instruments",
      "Basic major keys and tones/semitones",
      "Melodic minors, technical names and chromatic scales",
      "Full tonality and the circle of fifths",
      "Diatonic intervals and basic qualities",
      "Any interval, augmented and diminished",
      "The tonic triad",
      "Primary chords, supertonic and inversions",
      "Cadences and harmonizing melodies",
      "Foundational terms and articulation",
      "Ornaments, instruments and voices",
      "Music in context"
    ],
    lessons: [
      { week: 1, file: "week-01-rhythm.html", date: "2026-11-28",
        summary: "Every note value is exactly half of the one above it. Tap a row to hear it against a steady crotchet pulse, and watch the blocks light up in time.",
        tags: ["rhythm", "time signatures"] },
      { week: 2, file: "week-02-compound-time.html", date: "2026-11-28",
        summary: "Last week you learned each note value on its own. This week you will join them together correctly, learn how a second dot works, and meet compound time, where every beat divides into three.",
        tags: ["rhythm", "compound time"] },
      { week: 3, file: "week-03-irregular-metres.html", date: "2026-11-28",
        summary: "This week takes rhythm to its highest level: bars that do not divide evenly, groups of five and six, and rewriting a rhythm in a new time signature so that it still sounds exactly the same.",
        tags: ["rhythm", "irregular time"] },
      { week: 4, file: "week-04-clefs.html", date: "2026-11-28",
        summary: "Our focus moves from rhythm to pitch. Learn to read the treble and bass staves, go beyond them with ledger lines, change notes with sharps, flats and naturals, and move a melody up or down an octave.",
        tags: ["pitch", "clefs"] },
      { week: 5, file: "week-05-c-clefs-and-transposing.html", date: "2026-11-28",
        summary: "Meet the movable C clef, learn to raise or lower a note by a whole tone, discover that one piano key can have several names, and find out why a clarinet’s written C does not sound as C.",
        tags: ["pitch", "clefs", "transposing"] },
      { week: 6, file: "week-06-major-keys.html", date: "2026-11-28",
        summary: "Every major scale is built from the same ladder of tones and semitones. Learn the pattern, see why each key needs its own sharps or flats, and meet the minor keys that share them.",
        tags: ["scales", "keys"] },
      { week: 7, file: "week-07-minors-and-chromatic.html", date: "2026-11-28",
        summary: "Meet the second form of the minor scale, learn the professional name of every scale degree, and write a scale that moves only in semitones.",
        tags: ["scales", "minor keys"] },
      { week: 8, file: "week-08-circle-of-fifths.html", date: "2026-11-28",
        summary: "Complete your key vocabulary up to six sharps and six flats, learn the fixed order in which sharps and flats appear, and use the circle of fifths to work out any key signature.",
        tags: ["keys", "circle of fifths"] },
      { week: 9, file: "week-09-intervals.html", date: "2026-11-28",
        summary: "An interval measures the distance between two notes. First count the number of letter names, then decide whether it is perfect, major or minor.",
        tags: ["intervals"] },
      { week: 10, file: "week-10-any-interval.html", date: "2026-11-28",
        summary: "Stretch or squash an interval by a semitone and it becomes augmented or diminished. Learn to name intervals on any note, avoid enharmonic traps, and name intervals wider than an octave.",
        tags: ["intervals"] },
      { week: 11, file: "week-11-tonic-triad.html", date: "2026-11-28",
        summary: "Harmony begins here. Stack the 1st, 3rd and 5th notes of a scale and you have the tonic triad, the most important chord in any key.",
        tags: ["chords"] },
      { week: 12, file: "week-12-chords-and-inversions.html", date: "2026-11-28",
        summary: "Triads can be built on any degree of the scale. Learn the three primary chords, the supertonic chord, and how to rearrange a chord into first and second inversion.",
        tags: ["chords"] },
      { week: 13, file: "week-13-cadences.html", date: "2026-11-28",
        summary: "A cadence is a pair of chords that ends a phrase, like a full stop or a comma. Learn the three cadences, then use a step-by-step method to choose chords for a melody.",
        tags: ["chords", "cadences"] },
      { week: 14, file: "week-14-terms-and-articulation.html", date: "2026-11-28",
        summary: "The notes tell you what to play; these words and signs tell you how. Hear each one and learn what it means.",
        tags: ["terms", "articulation"] },
      { week: 15, file: "week-15-ornaments-and-instruments.html", date: "2026-11-28",
        summary: "Learn how composers decorate a melody, who plays it in the orchestra, and which voices sing it in a choir.",
        tags: ["ornaments", "instruments"] },
      { week: 16, file: "week-16-music-in-context.html", date: "2026-11-28",
        summary: "The final week brings everything together. Instead of learning new rules, you will hunt for them in real music: keys, intervals, chords, cadences, terms, ornaments, instruments and voices.",
        tags: ["score reading"] }
    ]
  },

  /* ---------- CM (MTAC Certificate of Merit) ----------
     These are placeholders. When a course is ready, upload its pages into
     its folder and fill in "weeks" (the outline) and "lessons" (the pages
     that are ready), exactly like the ABRSM course above. */
  { id: "cm-level-1-2", group: "CM", title: "CM Level 1 & 2",
    summary: "Certificate of Merit theory for Levels 1 and 2.",
    folder: "courses/cm-level-1-2/", weeks: [], lessons: [] },
  { id: "cm-level-3-4", group: "CM", title: "CM Level 3 & 4",
    summary: "Certificate of Merit theory for Levels 3 and 4.",
    folder: "courses/cm-level-3-4/", weeks: [], lessons: [] },
  { id: "cm-level-5-6", group: "CM", title: "CM Level 5 & 6",
    summary: "Certificate of Merit theory for Levels 5 and 6.",
    folder: "courses/cm-level-5-6/", weeks: [], lessons: [] },
  { id: "cm-level-7-8", group: "CM", title: "CM Level 7 & 8",
    summary: "Certificate of Merit theory for Levels 7 and 8.",
    folder: "courses/cm-level-7-8/", weeks: [], lessons: [] },
  { id: "cm-level-9-advanced", group: "CM", title: "CM Level 9 + Advanced",
    summary: "Certificate of Merit theory for Level 9 and Advanced.",
    folder: "courses/cm-level-9-advanced/", weeks: [], lessons: [] }
];

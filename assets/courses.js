/* =====================================================================
   SITE DATA — this is the only file you edit to add a new lesson.
   To add a lesson: upload the .html file into the course folder,
   then add one entry to that course's "lessons" list below.
   ===================================================================== */

window.SITE = {
  name: "Vicky's Piano Studio",
  tagline: "Interactive course materials for piano and music theory students.",
  initial: "V"
};

window.COURSES = [
  {
    id: "abrsm-theory",
    title: "ABRSM Music Theory · Grades 1–5",
    summary: "A 16-week visual course for students preparing for ABRSM theory exams. Every page lets you see it, hear it and try it.",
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
      { week: 1, file: "week-01-rhythm.html", date: "2026-11-23",
        summary: "Note and rest names (UK and US), breves to demisemiquavers, dots, ties and simple time signatures.",
        tags: ["rhythm", "time signatures"] },
      { week: 4, file: "week-04-clefs.html", date: "2026-11-23",
        summary: "Treble and bass clefs on a playable keyboard, middle C, ledger lines and a note-naming quiz.",
        tags: ["pitch", "clefs"] }
    ]
  }
];

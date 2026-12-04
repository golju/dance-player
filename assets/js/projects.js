// Each project has a stable id, a title, an audio path and optional lyrics and cover paths.
// Resolve media paths relative to index.html, for example './projects/rehearsal/track.mp3'.
export const projects = [
  {
    id: 'feeling-good',
    title: 'Feeling Good (short)',
    audio: './projects/feeling-good/track.mp3',
    lyrics: './projects/feeling-good/lyrics.lrc',
    cover: './projects/feeling-good/cover.png',
  },
  {
    id: 'kiss-from-a-rose-64s',
    title: 'Seal – Kiss from a Rose (short)',
    audio: './projects/kiss-from-a-rose/track.mp3?v=64s',
    lyrics: './projects/kiss-from-a-rose/lyrics.lrc?v=64s',
    cover: './projects/kiss-from-a-rose/cover.png',
  },
];

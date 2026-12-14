// Each project has an id, title, audio path, and optional waveform, lyrics, and cover paths.
// Resolve media paths relative to index.html, for example './projects/rehearsal/track.mp3'.
export const projects = [
  {
    id: 'feeling-good',
    title: 'Feeling Good (short)',
    audio: './projects/feeling-good/track.mp3',
    waveform: './projects/feeling-good/waveform.json',
    lyrics: './projects/feeling-good/lyrics.lrc',
    cover: './projects/feeling-good/cover.png',
  },
  {
    id: 'kiss-from-a-rose-64s',
    title: 'Seal – Kiss from a Rose (short)',
    audio: './projects/kiss-from-a-rose/track.mp3?v=64s',
    waveform: './projects/kiss-from-a-rose/waveform.json?v=64s',
    lyrics: './projects/kiss-from-a-rose/lyrics.lrc?v=seal-vocal-sync',
    cover: './projects/kiss-from-a-rose/cover.png',
  },
  {
    id: 'fitzpleasure',
    title: 'Fitzpleasure (short)',
    audio: './projects/fitzpleasure/track.mp3',
    waveform: './projects/fitzpleasure/waveform.json',
    lyrics: './projects/fitzpleasure/lyrics.lrc',
    cover: './projects/fitzpleasure/cover.jpg',
  },
  {
    id: 'devil-eyes',
    title: 'Hippie Sabotage – Devil Eyes',
    audio: './projects/devil-eyes/track.mp3',
    waveform: './projects/devil-eyes/waveform.json',
    lyrics: './projects/devil-eyes/lyrics.lrc',
    cover: './projects/devil-eyes/cover.png',
  },
  {
    id: 'stromae-l-enfer',
    title: 'Stromae — L’enfer',
    audio: './projects/stromae-l-enfer/track.mp3?v=stromae-142',
    waveform: './projects/stromae-l-enfer/waveform.json?v=stromae-142',
    lyrics: './projects/stromae-l-enfer/lyrics.lrc?v=karaoke-fr-ru',
  },
];

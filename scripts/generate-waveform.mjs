import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { waveformLevels } from '../assets/js/waveform.mjs';

const [audioPath, outputPath] = process.argv.slice(2);
if (!audioPath || !outputPath) {
  console.error('Usage: node scripts/generate-waveform.mjs track.mp3 waveform.json');
  process.exit(1);
}

const sampleRate = 44100;
const bytes = execFileSync('ffmpeg', [
  '-v', 'error', '-i', audioPath, '-map', '0:a:0',
  '-ac', '2', '-ar', String(sampleRate), '-f', 'f32le', 'pipe:1',
], { maxBuffer: 256 * 1024 * 1024 });
const length = bytes.length / 8;
const channels = [new Float32Array(length), new Float32Array(length)];
for (let frame = 0; frame < length; frame++) {
  channels[0][frame] = bytes.readFloatLE(frame * 8);
  channels[1][frame] = bytes.readFloatLE(frame * 8 + 4);
}
const levels = waveformLevels({
  length,
  numberOfChannels: channels.length,
  getChannelData: (channel) => channels[channel],
});
const data = { duration: length / sampleRate, levels: Array.from(levels, (level) => Number(level.toFixed(5))) };
writeFileSync(outputPath, JSON.stringify(data) + '\n');

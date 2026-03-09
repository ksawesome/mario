/**
 * Retro Sound Effects & Music Generator
 * Synthesizes authentic chiptune-style WAV audio files.
 * Run: node scripts/generate-audio.js
 */

import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const AUDIO_DIR = join(__dirname, '..', 'public', 'assets', 'audio');
mkdirSync(AUDIO_DIR, { recursive: true });

const SAMPLE_RATE = 22050;

// ==================== WAV ENCODER ====================

function createWAV(samples, sampleRate = SAMPLE_RATE) {
  const numSamples = samples.length;
  const byteRate = sampleRate * 2; // 16-bit mono
  const dataSize = numSamples * 2;
  const fileSize = 44 + dataSize;

  const buffer = Buffer.alloc(fileSize);
  let offset = 0;

  // RIFF header
  buffer.write('RIFF', offset); offset += 4;
  buffer.writeUInt32LE(fileSize - 8, offset); offset += 4;
  buffer.write('WAVE', offset); offset += 4;

  // fmt chunk
  buffer.write('fmt ', offset); offset += 4;
  buffer.writeUInt32LE(16, offset); offset += 4;       // chunk size
  buffer.writeUInt16LE(1, offset); offset += 2;        // PCM
  buffer.writeUInt16LE(1, offset); offset += 2;        // mono
  buffer.writeUInt32LE(sampleRate, offset); offset += 4;
  buffer.writeUInt32LE(byteRate, offset); offset += 4;
  buffer.writeUInt16LE(2, offset); offset += 2;        // block align
  buffer.writeUInt16LE(16, offset); offset += 2;       // bits per sample

  // data chunk
  buffer.write('data', offset); offset += 4;
  buffer.writeUInt32LE(dataSize, offset); offset += 4;

  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(s * 32767), offset);
    offset += 2;
  }

  return buffer;
}

// ==================== OSCILLATORS ====================

function square(phase) {
  return phase % 1 < 0.5 ? 1 : -1;
}

function triangle(phase) {
  const p = phase % 1;
  return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
}

function sawtooth(phase) {
  return 2 * (phase % 1) - 1;
}

function noise() {
  return Math.random() * 2 - 1;
}

function sine(phase) {
  return Math.sin(2 * Math.PI * phase);
}

// ==================== ENVELOPE ====================

function envelope(t, attack, decay, sustain, release, duration) {
  if (t < attack) return t / attack;
  if (t < attack + decay) return 1 - (1 - sustain) * (t - attack) / decay;
  if (t < duration - release) return sustain;
  if (t < duration) return sustain * (duration - t) / release;
  return 0;
}

// ==================== SOUND GENERATORS ====================

function generateJump() {
  const duration = 0.25;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(numSamples);

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    // Ascending frequency sweep: 200 -> 800 Hz
    const freq = 200 + 2400 * (t / duration);
    const phase = t * freq;
    const env = envelope(t, 0.01, 0.05, 0.6, 0.08, duration);
    samples[i] = square(phase) * env * 0.35;
  }

  return samples;
}

function generateCoin() {
  const duration = 0.2;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(numSamples);

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    // Two-tone ding: B5 then E6
    const freq = t < 0.08 ? 987.77 : 1318.51;
    const phase = t * freq;
    const env = envelope(t, 0.005, 0.03, 0.5, 0.1, duration);
    samples[i] = (square(phase) * 0.3 + triangle(phase) * 0.2) * env;
  }

  return samples;
}

function generateStomp() {
  const duration = 0.15;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(numSamples);

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    // Short noise burst + low thud
    const env = envelope(t, 0.005, 0.03, 0.3, 0.05, duration);
    const thud = sine(t * (100 - 60 * t / duration)) * env * 0.5;
    const crunch = noise() * env * 0.3 * Math.max(0, 1 - t * 10);
    samples[i] = thud + crunch;
  }

  return samples;
}

function generatePowerup() {
  const duration = 0.6;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(numSamples);

  // Ascending arpeggio: C5 -> E5 -> G5 -> C6
  const notes = [523.25, 659.25, 783.99, 1046.5];
  const noteLen = duration / notes.length;

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    const noteIdx = Math.min(Math.floor(t / noteLen), notes.length - 1);
    const freq = notes[noteIdx];
    const localT = t - noteIdx * noteLen;
    const phase = t * freq;
    const env = envelope(localT, 0.01, 0.02, 0.7, 0.05, noteLen);
    const overall = envelope(t, 0.01, 0.1, 0.8, 0.15, duration);
    samples[i] = (square(phase) * 0.2 + triangle(phase) * 0.2) * env * overall;
  }

  return samples;
}

function generateDeath() {
  const duration = 0.8;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(numSamples);

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    // Descending sad tones
    const freq = 600 - 400 * (t / duration);
    const phase = t * freq;
    const env = envelope(t, 0.01, 0.1, 0.5, 0.3, duration);
    // Add vibrato
    const vibrato = Math.sin(t * 6 * Math.PI * 2) * 0.02;
    samples[i] = triangle(phase + vibrato) * env * 0.4;
  }

  return samples;
}

function generateBump() {
  const duration = 0.1;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(numSamples);

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 150 - 100 * (t / duration);
    const phase = t * freq;
    const env = envelope(t, 0.005, 0.02, 0.3, 0.04, duration);
    samples[i] = (square(phase) * 0.2 + noise() * 0.15) * env;
  }

  return samples;
}

function generateFlag() {
  const duration = 1.2;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(numSamples);

  // Triumphant ascending fanfare: G4 C5 E5 G5 C6 E6
  const notes = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51];
  const noteLen = duration / notes.length;

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    const noteIdx = Math.min(Math.floor(t / noteLen), notes.length - 1);
    const freq = notes[noteIdx];
    const localT = t - noteIdx * noteLen;
    const phase = t * freq;
    const env = envelope(localT, 0.01, 0.02, 0.8, 0.05, noteLen);
    const overall = envelope(t, 0.01, 0.05, 0.9, 0.2, duration);
    samples[i] = (square(phase) * 0.15 + triangle(phase) * 0.2) * env * overall;
  }

  return samples;
}

function generateGameOver() {
  const duration = 1.5;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(numSamples);

  // Slow descending melody: E5 D5 C5 B4 A4
  const notes = [659.25, 587.33, 523.25, 493.88, 440.0];
  const noteLen = duration / notes.length;

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    const noteIdx = Math.min(Math.floor(t / noteLen), notes.length - 1);
    const freq = notes[noteIdx];
    const localT = t - noteIdx * noteLen;
    const phase = t * freq;
    const env = envelope(localT, 0.02, 0.05, 0.6, 0.1, noteLen);
    const overall = envelope(t, 0.01, 0.1, 0.7, 0.4, duration);
    samples[i] = triangle(phase) * env * overall * 0.35;
  }

  return samples;
}

// ==================== MUSIC GENERATORS ====================

function generateTitleMusic() {
  // Dreamy romantic chiptune loop ~8 seconds
  const duration = 8.0;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(numSamples);
  const bpm = 100;
  const beatLen = 60 / bpm;

  // Melody (in Hz) — gentle romantic theme
  // C major / A minor feel
  const melody = [
    523.25, 0, 659.25, 0, 783.99, 0, 659.25, 0,  // C5 . E5 . G5 . E5 .
    698.46, 0, 587.33, 0, 523.25, 0, 0, 0,        // F5 . D5 . C5 . . .
    523.25, 0, 659.25, 0, 783.99, 0, 1046.5, 0,   // C5 . E5 . G5 . C6 .
    880.0, 0, 783.99, 0, 659.25, 0, 0, 0,         // A5 . G5 . E5 . . .
  ];

  // Bass line
  const bass = [
    130.81, 130.81, 130.81, 130.81, 174.61, 174.61, 174.61, 174.61, // C3 F3
    164.81, 164.81, 164.81, 164.81, 196.0, 196.0, 196.0, 196.0,    // E3 G3
    130.81, 130.81, 130.81, 130.81, 174.61, 174.61, 174.61, 174.61, // C3 F3
    220.0, 220.0, 220.0, 220.0, 196.0, 196.0, 196.0, 196.0,        // A3 G3
  ];

  const eighthNote = beatLen / 2;

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    const loopT = t % duration;

    // Melody
    const melodyIdx = Math.floor(loopT / eighthNote) % melody.length;
    const melFreq = melody[melodyIdx];
    let mel = 0;
    if (melFreq > 0) {
      const localT = loopT - Math.floor(loopT / eighthNote) * eighthNote;
      const melEnv = envelope(localT, 0.01, 0.03, 0.5, 0.05, eighthNote);
      mel = triangle(t * melFreq) * melEnv * 0.2;
      // Add subtle vibrato
      mel += sine(t * melFreq * 1.002) * melEnv * 0.05;
    }

    // Bass
    const bassIdx = Math.floor(loopT / eighthNote) % bass.length;
    const bassFreq = bass[bassIdx];
    const bassLocalT = loopT - Math.floor(loopT / eighthNote) * eighthNote;
    const bassEnv = envelope(bassLocalT, 0.01, 0.05, 0.4, 0.05, eighthNote);
    const bas = triangle(t * bassFreq) * bassEnv * 0.15;

    // Gentle arpeggio pad
    const arpFreqs = [261.63, 329.63, 392.0, 523.25]; // C4 E4 G4 C5
    const arpIdx = Math.floor(loopT / (eighthNote / 2)) % arpFreqs.length;
    const arpFreq = arpFreqs[arpIdx];
    const arpEnv = 0.06;
    const arp = sine(t * arpFreq) * arpEnv;

    samples[i] = mel + bas + arp;
  }

  return samples;
}

function generateGameMusic() {
  // Upbeat adventure chiptune ~8 seconds loop
  const duration = 8.0;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(numSamples);
  const bpm = 140;
  const beatLen = 60 / bpm;
  const eighth = beatLen / 2;

  // Energetic melody — C major adventure theme
  const melody = [
    523.25, 523.25, 0, 523.25, 0, 659.25, 783.99, 0,   // C5 C5 . C5 . E5 G5 .
    659.25, 0, 523.25, 0, 392.0, 0, 440.0, 0,           // E5 . C5 . G4 . A4 .
    493.88, 0, 523.25, 0, 587.33, 0, 659.25, 0,         // B4 . C5 . D5 . E5 .
    783.99, 0, 659.25, 0, 523.25, 0, 0, 0,              // G5 . E5 . C5 . . .
    880.0, 0, 783.99, 0, 659.25, 0, 783.99, 0,          // A5 . G5 . E5 . G5 .
    659.25, 0, 523.25, 0, 587.33, 0, 523.25, 0,         // E5 . C5 . D5 . C5 .
    440.0, 0, 493.88, 0, 523.25, 0, 659.25, 0,          // A4 . B4 . C5 . E5 .
    783.99, 0, 0, 0, 523.25, 0, 0, 0,                   // G5 . . . C5 . . .
  ];

  // Driving bass
  const bass = [
    130.81, 0, 130.81, 0, 130.81, 0, 130.81, 0, // C3
    174.61, 0, 174.61, 0, 174.61, 0, 174.61, 0, // F3
    196.0, 0, 196.0, 0, 196.0, 0, 196.0, 0,     // G3
    130.81, 0, 196.0, 0, 130.81, 0, 0, 0,       // C3 G3 C3
    220.0, 0, 220.0, 0, 220.0, 0, 220.0, 0,     // A3
    174.61, 0, 174.61, 0, 174.61, 0, 174.61, 0, // F3
    196.0, 0, 196.0, 0, 196.0, 0, 196.0, 0,     // G3
    130.81, 0, 196.0, 0, 130.81, 0, 0, 0,       // C3 G3 C3
  ];

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    const loopT = t % duration;

    // Melody - square wave for that classic NES sound
    const melIdx = Math.floor(loopT / eighth) % melody.length;
    const melFreq = melody[melIdx];
    let mel = 0;
    if (melFreq > 0) {
      const localT = loopT - Math.floor(loopT / eighth) * eighth;
      const melEnv = envelope(localT, 0.008, 0.02, 0.6, 0.03, eighth);
      mel = square(t * melFreq) * melEnv * 0.18;
    }

    // Bass - triangle wave
    const basIdx = Math.floor(loopT / eighth) % bass.length;
    const basFreq = bass[basIdx];
    let bas = 0;
    if (basFreq > 0) {
      const localT = loopT - Math.floor(loopT / eighth) * eighth;
      const basEnv = envelope(localT, 0.008, 0.03, 0.5, 0.03, eighth);
      bas = triangle(t * basFreq) * basEnv * 0.2;
    }

    // Percussion - noise channel on beats 1 and 3
    let perc = 0;
    const beatInLoop = loopT / beatLen;
    const beatFrac = beatInLoop % 1;
    if (beatFrac < 0.1) {
      const kick = sine(t * (200 - 150 * beatFrac / 0.1)) * (1 - beatFrac / 0.1) * 0.15;
      perc += kick;
    }
    // Hi-hat on every eighth
    const eighthFrac = (loopT % eighth) / eighth;
    if (eighthFrac < 0.05) {
      perc += noise() * (1 - eighthFrac / 0.05) * 0.06;
    }

    samples[i] = mel + bas + perc;
  }

  return samples;
}

function generateEndingMusic() {
  // Gentle, romantic chiptune — slower, major key, warm ~10 seconds
  const duration = 10.0;
  const numSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(numSamples);
  const bpm = 80;
  const beatLen = 60 / bpm;
  const quarter = beatLen;

  // Gentle romantic melody — F major
  const melody = [
    698.46, 0, 880.0, 0, 1046.5, 0, 0, 0,              // F5 . A5 . C6 . . .
    880.0, 0, 698.46, 0, 587.33, 0, 0, 0,               // A5 . F5 . D5 . . .
    659.25, 0, 783.99, 0, 880.0, 0, 0, 0,               // E5 . G5 . A5 . . .
    783.99, 0, 659.25, 0, 523.25, 0, 0, 0,              // G5 . E5 . C5 . . .
    698.46, 0, 880.0, 0, 1046.5, 0, 1174.66, 0,         // F5 . A5 . C6 . D6 .
    1046.5, 0, 880.0, 0, 698.46, 0, 0, 0,               // C6 . A5 . F5 . . .
    783.99, 0, 880.0, 0, 1046.5, 0, 0, 0,               // G5 . A5 . C6 . . .
    880.0, 0, 0, 0, 698.46, 0, 0, 0,                    // A5 . . . F5 . . .
  ];

  // Warm bass
  const bass = [
    174.61, 0, 174.61, 0, 174.61, 0, 174.61, 0,  // F3
    146.83, 0, 146.83, 0, 146.83, 0, 146.83, 0,  // D3
    130.81, 0, 130.81, 0, 130.81, 0, 130.81, 0,  // C3
    164.81, 0, 164.81, 0, 196.0, 0, 196.0, 0,    // E3 G3
    174.61, 0, 174.61, 0, 174.61, 0, 174.61, 0,  // F3
    146.83, 0, 146.83, 0, 146.83, 0, 146.83, 0,  // D3
    196.0, 0, 196.0, 0, 196.0, 0, 196.0, 0,      // G3
    174.61, 0, 174.61, 0, 130.81, 0, 130.81, 0,  // F3 C3
  ];

  const eighth = beatLen / 2;

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    const loopT = t % duration;

    // Melody - triangle for warmth
    const melIdx = Math.floor(loopT / eighth) % melody.length;
    const melFreq = melody[melIdx];
    let mel = 0;
    if (melFreq > 0) {
      const localT = loopT - Math.floor(loopT / eighth) * eighth;
      const melEnv = envelope(localT, 0.02, 0.05, 0.5, 0.08, eighth);
      mel = triangle(t * melFreq) * melEnv * 0.18;
      // Soft shimmer
      mel += sine(t * melFreq * 2) * melEnv * 0.04;
    }

    // Bass
    const basIdx = Math.floor(loopT / eighth) % bass.length;
    const basFreq = bass[basIdx];
    let bas = 0;
    if (basFreq > 0) {
      const localT = loopT - Math.floor(loopT / eighth) * eighth;
      const basEnv = envelope(localT, 0.02, 0.05, 0.4, 0.06, eighth);
      bas = sine(t * basFreq) * basEnv * 0.15;
    }

    // Gentle arpeggiated pad
    const padFreqs = [349.23, 440.0, 523.25, 698.46]; // F4 A4 C5 F5
    const padIdx = Math.floor(loopT / (eighth * 1.5)) % padFreqs.length;
    const pad = sine(t * padFreqs[padIdx]) * 0.04;

    samples[i] = mel + bas + pad;
  }

  return samples;
}

// ==================== SAVE ALL ====================

function saveWAV(filename, samples) {
  const wav = createWAV(samples);
  // Save as .wav and also check if OGG fallback is needed
  const path = join(AUDIO_DIR, filename);
  writeFileSync(path, wav);
  console.log(`  ✓ ${filename} (${(wav.length / 1024).toFixed(1)} KB)`);
}

console.log('\n🎵 Generating retro sound effects & music...\n');

console.log('Sound Effects:');
saveWAV('jump.wav', generateJump());
saveWAV('coin.wav', generateCoin());
saveWAV('stomp.wav', generateStomp());
saveWAV('powerup.wav', generatePowerup());
saveWAV('death.wav', generateDeath());
saveWAV('bump.wav', generateBump());
saveWAV('flag.wav', generateFlag());
saveWAV('gameover.wav', generateGameOver());

console.log('\nMusic:');
saveWAV('title-music.wav', generateTitleMusic());
saveWAV('game-music.wav', generateGameMusic());
saveWAV('ending-music.wav', generateEndingMusic());

console.log('\n✅ All audio generated!');
console.log('💡 All files are WAV format with real synthesized chiptune audio.\n');

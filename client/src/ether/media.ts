// What can travel with a thought (echo_media.dart, media_draft_preview.dart,
// mirror_screen.dart): one fragment — an image from the gallery, or
// twenty seconds of voice — sealed under the echo's key. The limits and
// the words are the product's; the browser's own picker stands for the
// gallery, its own recorder for the microphone.

import { FRENCH_SPEAKER, type Speaker } from '../voice/voice';
import type { EchoMedia } from './echo';

export const IMAGE_MAX_BYTES = 1048576;
export const AUDIO_MAX_BYTES = 524288;
// `imageQuality: 78`, `maxWidth: 1600`.
const IMAGE_MAX_WIDTH = 1600;
const IMAGE_QUALITY = 0.78;
export const AUDIO_MAX_MS = 20000;

export interface MediaWords {
  readonly imageTooHeavy: string;
  readonly imageRefused: string;
  readonly audioTooHeavy: string;
  readonly microphoneClosed: string;
  readonly fragmentDissolved: string;
}

export const MEDIA_WORDS: MediaWords = Object.freeze({
  imageTooHeavy: 'CE FRAGMENT VISUEL EST TROP LOURD.',
  imageRefused: 'LE FRAGMENT VISUEL REFUSE DE VENIR.',
  audioTooHeavy: 'CE FRAGMENT SONORE EST TROP LOURD.',
  microphoneClosed: 'LE MICROPHONE RESTE FERMÉ.',
  fragmentDissolved: 'LE FRAGMENT SONORE S\u2019EST DISSOUT.',
});

// The words as the speaker says them (mirror_screen.dart,
// reveal_sheet.dart) — French without one.
export function mediaWords(speak: Speaker = FRENCH_SPEAKER): MediaWords {
  if (!speak.isEnglish) return MEDIA_WORDS;
  return Object.freeze({
    imageTooHeavy: 'THIS VISUAL FRAGMENT IS TOO HEAVY.',
    imageRefused: 'THE VISUAL FRAGMENT REFUSES TO COME.',
    audioTooHeavy: 'THIS SOUND FRAGMENT IS TOO HEAVY.',
    microphoneClosed: 'THE MICROPHONE STAYS SHUT.',
    fragmentDissolved: 'THE SOUND FRAGMENT HAS DISSOLVED.',
  });
}

function blobToDataUrl(blob: Blob, words: MediaWords): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error(words.imageRefused));
        return;
      }
      resolve(result);
    };
    reader.onerror = () => reject(new Error(words.imageRefused));
    reader.readAsDataURL(blob);
  });
}

// The size, told as the product tells it: « <name> · <n> KO ».
export function kiloOctets(bytes: number): number {
  return Math.round(bytes / 1024);
}

// An image re-encoded on the device: at most 1600 px wide, JPEG at 78 —
// then weighed. Refused with the product's word when it will not come
// or weighs too much. `speak` dresses the refusal (mirror_screen.dart);
// without one the canonical French answers.
export async function readImageFile(file: File, speak: Speaker = FRENCH_SPEAKER): Promise<EchoMedia> {
  const words = mediaWords(speak);
  if (!file.type.startsWith('image/')) throw new Error(words.imageRefused);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(words.imageRefused);
  }
  const scale = Math.min(1, IMAGE_MAX_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (context === null) throw new Error(words.imageRefused);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', IMAGE_QUALITY));
  if (blob === null) throw new Error(words.imageRefused);
  if (blob.size > IMAGE_MAX_BYTES) throw new Error(words.imageTooHeavy);
  return { kind: 'image', dataUrl: await blobToDataUrl(blob, words), bytes: blob.size, name: file.name };
}

// Whether this browser can record a voice at all.
export function canRecord(): boolean {
  return typeof MediaRecorder !== 'undefined' && navigator.mediaDevices !== undefined && navigator.mediaDevices !== null;
}

// The handle that stops a recording sooner than the twenty seconds.
export interface RecordingHandle {
  stop(): void;
}

// Twenty seconds at most, stopped by a timer. `onEnd` receives the
// blob once — or the word of a closed microphone (dressed by `speak`,
// mirror_screen.dart). The caller stops it sooner with the handle.
export async function startRecording(onEnd: (blob: Blob) => void, speak: Speaker = FRENCH_SPEAKER): Promise<RecordingHandle> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    throw new Error(mediaWords(speak).microphoneClosed);
  }
  // The browser's own container (webm/opus, or mp4 on Safari).
  const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((type) => MediaRecorder.isTypeSupported(type)) ?? '';
  const recorder = mimeType === '' ? new MediaRecorder(stream) : new MediaRecorder(stream, { mimeType });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  let timer = 0;
  recorder.onstop = () => {
    clearTimeout(timer);
    for (const track of stream.getTracks()) track.stop();
    onEnd(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
  };
  recorder.start();
  timer = window.setTimeout(() => recorder.stop(), AUDIO_MAX_MS);
  return {
    stop(): void {
      clearTimeout(timer);
      if (recorder.state !== 'inactive') recorder.stop();
    },
  };
}

// The recorded blob weighed and read, or refused with the product's word
// (dressed by `speak`, mirror_screen.dart).
export async function recordedToMedia(blob: Blob, speak: Speaker = FRENCH_SPEAKER): Promise<EchoMedia> {
  const words = mediaWords(speak);
  if (blob.size > AUDIO_MAX_BYTES) throw new Error(words.audioTooHeavy);
  return { kind: 'audio', dataUrl: await blobToDataUrl(blob, words), bytes: blob.size, name: '' };
}

// One voice at a time: the author's re-listening, the reader's fragment
// and a song door's borrowed voice share this.
let playing: HTMLAudioElement | null = null;

/** Plays one sound — a fragment's data URL, or a borrowed voice's URL. */
export function playAudio(source: string, onEnd?: () => void, onError?: () => void): void {
  stopPlayback();
  const voice = new Audio(source);
  playing = voice;
  voice.onended = () => {
    if (playing === voice) playing = null;
    if (onEnd !== undefined) onEnd();
  };
  voice.onerror = () => {
    if (playing === voice) playing = null;
    if (onError !== undefined) onError();
  };
  voice.play().catch(() => {
    if (playing === voice) playing = null;
    if (onError !== undefined) onError();
  });
}

export function stopPlayback(): void {
  if (playing === null) return;
  playing.onended = null;
  playing.onerror = null;
  playing.pause();
  playing = null;
}

// ── Scenery for the demo ether ────────────────────────────────────────
// A fragment of image and a fragment of voice, drawn and synthesised at
// load: nothing is shipped, and the reader's veil and fragment have
// something to show before any backend.

// A slow nebula: three soft lights over the void. Returns the media as
// the picker would: the image, weighed from its data URL.
export function makeDemoImage(): EchoMedia {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 400;
  const context = canvas.getContext('2d');
  if (context === null) throw new Error(MEDIA_WORDS.imageRefused);
  const base = context.createLinearGradient(0, 0, 0, 400);
  base.addColorStop(0, '#07090f');
  base.addColorStop(1, '#030508');
  context.fillStyle = base;
  context.fillRect(0, 0, 640, 400);
  const lights: [number, number, number, string][] = [
    [420, 150, 190, 'rgba(99, 102, 241, 0.55)'],
    [210, 250, 170, 'rgba(20, 184, 166, 0.45)'],
    [330, 90, 120, 'rgba(139, 92, 246, 0.4)'],
  ];
  for (const [x, y, radius, color] of lights) {
    const glow = context.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(3, 5, 8, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, 640, 400);
  }
  // Stars.
  let seed = 7919;
  const next = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 140; i += 1) {
    const alpha = 0.25 + next() * 0.6;
    context.fillStyle = `rgba(244, 244, 246, ${alpha.toFixed(2)})`;
    const size = next() < 0.85 ? 1 : 2;
    context.fillRect(Math.floor(next() * 640), Math.floor(next() * 400), size, size);
  }
  const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
  // A data URL's base64 carries three bytes for four characters.
  const bytes = Math.round((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75);
  return { kind: 'image', dataUrl, bytes, name: 'une-nebuleuse.jpg' };
}

// A breath of three tones, 2.4 s — the shape of a voice without a
// voice. 22 050 Hz, sixteen bits, one channel.
export function makeDemoAudio(): EchoMedia {
  const rate = 22050;
  const seconds = 2.4;
  const count = Math.floor(rate * seconds);
  const pcm = new Int16Array(count);
  const tones = [220, 277.18, 329.63];
  for (let i = 0; i < count; i += 1) {
    const t = i / rate;
    // A slow swell, then the exhale.
    const envelope = Math.min(1, t / 0.5) * Math.min(1, (seconds - t) / 0.9);
    let sample = 0;
    for (const frequency of tones) sample += Math.sin(2 * Math.PI * frequency * t);
    pcm[i] = Math.round((sample / tones.length) * envelope * 0.5 * 32767);
  }
  const buffer = new ArrayBuffer(44 + pcm.length * 2);
  const view = new DataView(buffer);
  const writeText = (offset: number, text: string): void => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeText(0, 'RIFF');
  view.setUint32(4, 36 + pcm.length * 2, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i += 1) view.setInt16(44 + i * 2, pcm[i]!, true);
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
  return { kind: 'audio', dataUrl: `data:audio/wav;base64,${btoa(binary)}`, bytes: buffer.byteLength, name: '' };
}

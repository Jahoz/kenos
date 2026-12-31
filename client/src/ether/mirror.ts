// The Mirror's side (mirror_screen.dart): what can travel with the
// thought — an image, a voice, a cultural door — one at most; and the
// origin line. The page, the intention and the seal stay in the HUD.

import { EXCERPT_LABELS, doorHost, parseLink, type Excerpt } from './excerpt';
import {
  canRecord,
  kiloOctets,
  playAudio,
  readImageFile,
  recordedToMedia,
  startRecording,
  stopPlayback,
  type RecordingHandle,
} from './media';
import { originWords, resolveOrigin } from '../app/origin';
import { dress } from '../app/naked';
import { FRENCH_SPEAKER, type Speaker } from '../voice/voice';
import type { EchoMedia } from './echo';

export interface MirrorWords {
  readonly attach: string;
  readonly doorTitle: string;
  readonly doorBody: string;
  readonly doorSeal: string;
  readonly doorCancel: string;
  readonly doorHint: string;
  readonly doorMalformed: string;
  readonly sealedWithEcho: string;
  readonly removeDoor: string;
  readonly imageKind: string;
  readonly audioKind: string;
  readonly removeFragment: string;
  readonly listen: string;
  readonly stop: string;
  readonly recording: string;
}

export const MIRROR_WORDS: MirrorWords = Object.freeze({
  attach: 'Une seule chose peut voyager avec elle, scellée sous la même clé :',
  doorTitle: 'UNE PORTE CULTURELLE',
  doorBody: 'Colle un lien Spotify ou YouTube.\nIl voyagera scellé avec ton écho — seul le lecteur unique pourra l\u2019ouvrir.',
  doorSeal: 'Sceller la porte',
  doorCancel: 'Annuler',
  doorHint: 'https://…',
  doorMalformed: 'CE LIEN N\u2019EST NI SPOTIFY NI YOUTUBE.',
  sealedWithEcho: 'SCELLÉE AVEC L\u2019ÉCHO — LE LECTEUR SEUL L\u2019OUVRIRA',
  removeDoor: 'Retirer la porte',
  imageKind: 'FRAGMENT VISUEL',
  audioKind: 'FRAGMENT SONORE',
  removeFragment: 'Retirer le fragment',
  listen: 'Écouter',
  stop: 'Arrêter',
  recording: 'Arrêter',
});

// The words as the speaker says them (mirror_screen.dart): the attach
// line, the cultural door's dialog, the sealed-door note and the
// recording chip. The preview's own words (`imageKind`, `audioKind`,
// `removeFragment`, `listen`, `stop`) are plain French in the Dart —
// media_draft_preview.dart never picks them — so they stay French in
// both tongues. `recording` is the sound chip's ARRÊTER/STOP.
export function mirrorWords(speak: Speaker = FRENCH_SPEAKER): MirrorWords {
  if (!speak.isEnglish) return MIRROR_WORDS;
  return Object.freeze({
    attach: 'One single thing may travel with it, sealed under the same key:',
    doorTitle: 'A CULTURAL DOOR',
    doorBody: 'Paste a Spotify or YouTube link.\nIt will travel sealed with your echo — only the single reader will open it.',
    doorSeal: 'SEAL THE DOOR',
    doorCancel: 'CANCEL',
    doorHint: 'https://…',
    doorMalformed: 'THIS LINK IS NEITHER SPOTIFY NOR YOUTUBE.',
    sealedWithEcho: 'SEALED WITH THE ECHO — ONLY THE READER OPENS IT',
    removeDoor: 'Remove the door',
    imageKind: 'FRAGMENT VISUEL',
    audioKind: 'FRAGMENT SONORE',
    removeFragment: 'Retirer le fragment',
    listen: 'Écouter',
    stop: 'Arrêter',
    recording: 'STOP',
  });
}

const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

// The Mirror's wiring: the HUD's word for refusals, whether the
// attached flag changed, and the voice the doors speak.
export interface MirrorSideOptions {
  readonly onWord: (message: string) => void;
  readonly onAttached?: ((attached: boolean) => void) | undefined;
  // The interface voice (kenos_voice.dart): the attachments and the
  // cultural door speak English on an English platform — French
  // canonical everywhere else.
  readonly speak?: Speaker | undefined;
}

// What travels with the thought: the door, the shore's name, the media.
export interface MirrorValue {
  readonly excerpt: Excerpt | null;
  readonly origin: string;
  readonly media: EchoMedia | null;
}

// The Mirror's side, as the author and the page drive it.
export interface MirrorSide {
  /** What travels with the thought. */
  value(): MirrorValue;
  /** The Mirror opens blank every time. */
  reset(): void;
  /** The sealing theatre: attachments and origin vanish from the page. */
  setSealing(value: boolean): void;
  /** Échap while the door's dialog stands: it closes, empty. */
  escape(): boolean;
}

export function createMirrorSide(root: HTMLElement, { onWord, onAttached, speak = FRENCH_SPEAKER }: MirrorSideOptions): MirrorSide {
  const imageChip = byId<HTMLButtonElement>('attach-image');
  const soundChip = byId<HTMLButtonElement>('attach-sound');
  const doorChip = byId<HTMLButtonElement>('attach-door');
  const imageInput = byId<HTMLInputElement>('image-input');
  const preview = byId<HTMLElement>('attach-preview');
  const thumb = byId<HTMLElement>('attach-thumb');
  const kindLine = byId<HTMLElement>('attach-kind');
  const detailLine = byId<HTMLElement>('attach-detail');
  const noteLine = byId<HTMLElement>('attach-note');
  const listenButton = byId<HTMLButtonElement>('attach-listen');
  const removeButton = byId<HTMLButtonElement>('attach-remove');
  const originLine = byId<HTMLButtonElement>('origin-line');
  const doorDialog = byId<HTMLElement>('door-dialog');
  const doorInput = byId<HTMLInputElement>('door-input');

  // The doors' voice: the words (mirror_screen.dart) and the origin
  // line's four states.
  const words = mirrorWords(speak);
  const origins = originWords(speak);

  // The static doors the Dart voices — the attach chips and the
  // cultural door's dialog — dressed once at init. The « ＋ » beside each
  // label wears a font of the device (app/naked.ts): no font of the page
  // carries it.
  dress(imageChip, `＋ ${speak.pick('Image', 'IMAGE')}`);
  dress(doorChip, `＋ ${speak.pick('Porte', 'DOOR')}`);
  byId<HTMLElement>('door-title').textContent = words.doorTitle;
  byId<HTMLElement>('door-body').textContent = words.doorBody;
  byId<HTMLButtonElement>('door-seal').textContent = words.doorSeal;
  byId<HTMLButtonElement>('door-cancel').textContent = words.doorCancel;

  let piece: EchoMedia | null = null; // { kind: 'image' | 'audio', dataUrl, bytes, name }
  let door: Excerpt | null = null; // { kind: 'song' | 'video', id, startSeconds }
  let origin = '';
  let originFailed = false;
  let resolving = false;
  let recording: RecordingHandle | null = null;
  let listening = false;
  let sealing = false;
  let doorCurtain = 0;

  function render(): void {
    const attached = piece !== null || door !== null;
    preview.hidden = !attached || sealing;
    const chipsLocked = sealing || recording !== null;
    imageChip.disabled = chipsLocked;
    doorChip.disabled = chipsLocked;
    soundChip.disabled = sealing || (recording === null && !canRecord());
    dress(soundChip, recording !== null ? `✕ ${words.recording}` : `＋ ${speak.pick('Son', 'SOUND')}`);
    soundChip.classList.toggle('is-recording', recording !== null);
    if (!attached) {
      stopPlayback();
      listening = false;
    }
    if (piece !== null) {
      const isImage = piece.kind === 'image';
      thumb.className = isImage ? 'attach-thumb is-image' : 'attach-thumb is-audio';
      thumb.style.backgroundImage = isImage ? `url("${piece.dataUrl}")` : '';
      kindLine.textContent = isImage ? words.imageKind : words.audioKind;
      detailLine.textContent = piece.name !== '' ? `${piece.name} · ${kiloOctets(piece.bytes)} KO` : `${kiloOctets(piece.bytes)} KO`;
      noteLine.textContent = '';
      removeButton.setAttribute('aria-label', words.removeFragment);
      removeButton.title = words.removeFragment;
      listenButton.hidden = piece.kind !== 'audio';
      listenButton.textContent = listening ? words.stop : words.listen;
    } else if (door !== null) {
      thumb.className = 'attach-thumb is-door';
      thumb.style.backgroundImage = '';
      kindLine.textContent = EXCERPT_LABELS[door.kind];
      detailLine.textContent = doorHost(door);
      noteLine.textContent = words.sealedWithEcho;
      removeButton.setAttribute('aria-label', words.removeDoor);
      removeButton.title = words.removeDoor;
      listenButton.hidden = true;
    }
    originLine.hidden = sealing;
    originLine.disabled = sealing || resolving;
    originLine.classList.toggle('is-named', origin !== '');
    if (resolving) originLine.textContent = origins.resolving;
    else if (origin !== '') originLine.textContent = origins.named(origin);
    else originLine.textContent = originFailed ? origins.unreachable : origins.rest;
    if (onAttached !== undefined) onAttached(piece !== null || door !== null);
  }

  function clearPiece(): void {
    stopPlayback();
    listening = false;
    piece = null;
  }

  // One thing travels: the media and the door exclude each other
  // (launch_echo accepts `media` XOR `excerpt`).
  imageChip.onclick = () => imageInput.click();
  imageInput.onchange = async () => {
    const file = imageInput.files !== null && imageInput.files.length > 0 ? imageInput.files[0]! : null;
    imageInput.value = '';
    if (file === null) return;
    try {
      const image = await readImageFile(file, speak);
      clearPiece();
      door = null;
      piece = image;
      render();
    } catch (error) {
      onWord((error as Error).message);
    }
  };

  soundChip.onclick = async () => {
    if (recording !== null) {
      recording.stop();
      return;
    }
    try {
      recording = await startRecording(async (blob) => {
        recording = null;
        try {
          const audio = await recordedToMedia(blob, speak);
          clearPiece();
          door = null;
          piece = audio;
        } catch (error) {
          onWord((error as Error).message);
        }
        render();
      }, speak);
    } catch (error) {
      recording = null;
      onWord((error as Error).message);
    }
    render();
  };

  doorChip.onclick = () => {
    doorCurtain += 1;
    doorInput.value = '';
    doorDialog.hidden = false;
    root.classList.add('is-guard');
    requestAnimationFrame(() => {
      doorDialog.classList.add('is-open');
      doorInput.focus();
    });
  };

  // The sheet takes 550 ms to go; a dialog reopened before it is gone
  // must not be hidden by the curtain of the one before.
  function closeDoorDialog(): void {
    doorDialog.classList.remove('is-open');
    root.classList.remove('is-guard');
    const curtain = ++doorCurtain;
    setTimeout(() => {
      if (curtain === doorCurtain) doorDialog.hidden = true;
    }, 550);
  }

  // seal_echo.dart — doorVerdict: `keep` (a link, the door attaches and
  // the media leaves), `renounce` (closed empty, no word), `malformed`.
  function sealDoor(): void {
    const pasted = doorInput.value.trim();
    closeDoorDialog();
    if (pasted === '') return;
    const excerpt = parseLink(pasted);
    if (excerpt === null) {
      onWord(words.doorMalformed);
      return;
    }
    clearPiece();
    door = excerpt;
    render();
  }
  byId<HTMLButtonElement>('door-seal').onclick = sealDoor;
  byId<HTMLButtonElement>('door-cancel').onclick = closeDoorDialog;
  doorDialog.onclick = (event) => {
    if (event.target === doorDialog) closeDoorDialog();
  };
  doorInput.onkeydown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      sealDoor();
    }
  };

  removeButton.onclick = () => {
    clearPiece();
    door = null;
    render();
  };

  // The author's re-listening (media_draft_preview.dart: ÉCOUTER / ARRÊTER).
  listenButton.onclick = () => {
    if (piece === null || piece.kind !== 'audio') return;
    if (listening) {
      stopPlayback();
      listening = false;
      render();
      return;
    }
    playAudio(
      piece.dataUrl,
      () => {
        listening = false;
        render();
      },
      () => {
        listening = false;
        render();
      },
    );
    listening = true;
    render();
  };

  // The origin line: a tap asks the shore's name (once a session), a
  // second tap takes it back; when the shore stays silent, a tap tries
  // again. Never a wall before the seal.
  originLine.onclick = async () => {
    if (sealing || resolving) return;
    if (origin !== '') {
      origin = '';
      originFailed = false;
      render();
      return;
    }
    resolving = true;
    render();
    const label = await resolveOrigin();
    resolving = false;
    if (label === null) originFailed = true;
    else {
      origin = label;
      originFailed = false;
    }
    render();
  };

  render();

  return {
    // What travels with the thought.
    value(): MirrorValue {
      return { excerpt: door, origin, media: piece };
    },

    // The Mirror opens blank every time.
    reset(): void {
      if (recording !== null) {
        recording.stop();
        recording = null;
      }
      clearPiece();
      door = null;
      origin = '';
      originFailed = false;
      sealing = false;
      closeDoorDialog();
      render();
    },

    // The sealing theatre: attachments and origin vanish from the page
    // (mirror_screen.dart, _sealing).
    setSealing(value: boolean): void {
      sealing = value;
      render();
    },

    // Échap while the door's dialog stands: it closes, empty. Says
    // whether it was open.
    escape(): boolean {
      if (doorDialog.hidden) return false;
      closeDoorDialog();
      doorChip.focus();
      return true;
    },
  };
}

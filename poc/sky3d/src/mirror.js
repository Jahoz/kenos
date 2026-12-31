// The Mirror's side (mirror_screen.dart): what can travel with the
// thought — an image, a voice, a cultural door — one at most; and the
// origin line. The page, the intention and the seal stay in the HUD.

import { EXCERPT_LABELS, doorHost, parseLink } from './excerpt.js';
import { canRecord, kiloOctets, playDataUrl, readImageFile, recordedToMedia, startRecording, stopPlayback } from './media.js';
import { ORIGIN_WORDS, resolveOrigin } from './origin.js';

export const MIRROR_WORDS = Object.freeze({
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

/** @type {(id: string) => any} */
const byId = (id) => document.getElementById(id);

export function createMirrorSide(root, { onWord, onAttached }) {
  const imageChip = byId('attach-image');
  const soundChip = byId('attach-sound');
  const doorChip = byId('attach-door');
  const imageInput = byId('image-input');
  const preview = byId('attach-preview');
  const thumb = byId('attach-thumb');
  const kindLine = byId('attach-kind');
  const detailLine = byId('attach-detail');
  const noteLine = byId('attach-note');
  const listenButton = byId('attach-listen');
  const removeButton = byId('attach-remove');
  const originLine = byId('origin-line');
  const doorDialog = byId('door-dialog');
  const doorInput = byId('door-input');

  let piece = null; // { kind: 'image' | 'audio', dataUrl, bytes, name }
  let door = null; // { kind: 'song' | 'video', id, startSeconds }
  let origin = '';
  let originFailed = false;
  let resolving = false;
  let recording = null;
  let listening = false;
  let sealing = false;
  let doorCurtain = 0;

  function render() {
    const attached = piece !== null || door !== null;
    preview.hidden = !attached || sealing;
    const chipsLocked = sealing || recording !== null;
    imageChip.disabled = chipsLocked;
    doorChip.disabled = chipsLocked;
    soundChip.disabled = sealing || (recording === null && !canRecord());
    soundChip.textContent = recording !== null ? `✕ ${MIRROR_WORDS.recording}` : '＋ Son';
    soundChip.classList.toggle('is-recording', recording !== null);
    if (!attached) {
      stopPlayback();
      listening = false;
    }
    if (piece !== null) {
      const isImage = piece.kind === 'image';
      thumb.className = isImage ? 'attach-thumb is-image' : 'attach-thumb is-audio';
      thumb.style.backgroundImage = isImage ? `url("${piece.dataUrl}")` : '';
      kindLine.textContent = isImage ? MIRROR_WORDS.imageKind : MIRROR_WORDS.audioKind;
      detailLine.textContent = piece.name !== '' ? `${piece.name} · ${kiloOctets(piece.bytes)} KO` : `${kiloOctets(piece.bytes)} KO`;
      noteLine.textContent = '';
      removeButton.setAttribute('aria-label', MIRROR_WORDS.removeFragment);
      removeButton.title = MIRROR_WORDS.removeFragment;
      listenButton.hidden = piece.kind !== 'audio';
      listenButton.textContent = listening ? MIRROR_WORDS.stop : MIRROR_WORDS.listen;
    } else if (door !== null) {
      thumb.className = 'attach-thumb is-door';
      thumb.style.backgroundImage = '';
      kindLine.textContent = EXCERPT_LABELS[door.kind];
      detailLine.textContent = doorHost(door);
      noteLine.textContent = MIRROR_WORDS.sealedWithEcho;
      removeButton.setAttribute('aria-label', MIRROR_WORDS.removeDoor);
      removeButton.title = MIRROR_WORDS.removeDoor;
      listenButton.hidden = true;
    }
    originLine.hidden = sealing;
    originLine.disabled = sealing || resolving;
    originLine.classList.toggle('is-named', origin !== '');
    if (resolving) originLine.textContent = ORIGIN_WORDS.resolving;
    else if (origin !== '') originLine.textContent = ORIGIN_WORDS.named(origin);
    else originLine.textContent = originFailed ? ORIGIN_WORDS.unreachable : ORIGIN_WORDS.rest;
    if (onAttached !== undefined) onAttached(piece !== null || door !== null);
  }

  function clearPiece() {
    stopPlayback();
    listening = false;
    piece = null;
  }

  // One thing travels: the media and the door exclude each other
  // (launch_echo accepts `media` XOR `excerpt`).
  imageChip.onclick = () => imageInput.click();
  imageInput.onchange = async () => {
    const file = imageInput.files !== null && imageInput.files.length > 0 ? imageInput.files[0] : null;
    imageInput.value = '';
    if (file === null) return;
    try {
      const image = await readImageFile(file);
      clearPiece();
      door = null;
      piece = image;
      render();
    } catch (error) {
      onWord(error.message);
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
          const audio = await recordedToMedia(blob);
          clearPiece();
          door = null;
          piece = audio;
        } catch (error) {
          onWord(error.message);
        }
        render();
      });
    } catch (error) {
      recording = null;
      onWord(error.message);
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
  function closeDoorDialog() {
    doorDialog.classList.remove('is-open');
    root.classList.remove('is-guard');
    const curtain = ++doorCurtain;
    setTimeout(() => {
      if (curtain === doorCurtain) doorDialog.hidden = true;
    }, 550);
  }

  // seal_echo.dart — doorVerdict: `keep` (a link, the door attaches and
  // the media leaves), `renounce` (closed empty, no word), `malformed`.
  function sealDoor() {
    const pasted = doorInput.value.trim();
    closeDoorDialog();
    if (pasted === '') return;
    const excerpt = parseLink(pasted);
    if (excerpt === null) {
      onWord(MIRROR_WORDS.doorMalformed);
      return;
    }
    clearPiece();
    door = excerpt;
    render();
  }
  byId('door-seal').onclick = sealDoor;
  byId('door-cancel').onclick = closeDoorDialog;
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
    playDataUrl(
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
    value() {
      return { excerpt: door, origin, media: piece };
    },

    // The Mirror opens blank every time.
    reset() {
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
    setSealing(value) {
      sealing = value;
      render();
    },

    // Échap while the door's dialog stands: it closes, empty. Says
    // whether it was open.
    escape() {
      if (doorDialog.hidden) return false;
      closeDoorDialog();
      doorChip.focus();
      return true;
    },
  };
}

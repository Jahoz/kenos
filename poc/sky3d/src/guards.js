// The guards' quiet dialog (anonymity_warning.dart, care_moment.dart): a
// title, a body, the lines that listen when there are any, and two
// doors — go on anyway, or take the thought back. It never quotes what
// was written: the words are the author's, the resources belong to
// everyone.

// The sheet takes 550 ms to go (styles.css).
const CURTAIN_MS = 550;

export function createGuards(root) {
  const dialog = document.getElementById('guard-dialog');
  const title = document.getElementById('guard-title');
  const body = document.getElementById('guard-body');
  const lines = document.getElementById('guard-lines');
  const go = document.getElementById('guard-go');
  const back = document.getElementById('guard-back');
  let settle = null;
  let curtain = 0;
  let curtainAt = 0;

  function close(answer) {
    if (settle === null) return;
    const done = settle;
    settle = null;
    dismiss();
    done(answer);
  }

  // The sheet takes its time to go; a dialog opened again before it is
  // gone must not be hidden by the curtain of the one before.
  function dismiss() {
    dialog.classList.remove('is-open');
    root.classList.remove('is-guard');
    clearTimeout(curtain);
    const at = ++curtainAt;
    curtain = setTimeout(() => {
      if (at === curtainAt) dialog.hidden = true;
    }, CURTAIN_MS);
  }

  go.onclick = () => close(true);
  back.onclick = () => close(false);

  return {
    get open() {
      return settle !== null;
    },

    // Échap, the system's back: the thought is taken back.
    takeBack() {
      close(false);
    },

    // Resolves true on the confirming door, false on the way back. With
    // `single`, one door only — the reader's REVENIR AU VIDE.
    /** @param {{ title: string, body: string, lines?: readonly string[], confirmLabel: string, takeBackLabel: string, single?: boolean }} spec */
    confirm({ title: heading, body: text, lines: listening = [], confirmLabel, takeBackLabel, single = false }) {
      close(false);
      // The curtain of the dialog before, if any, is called off.
      clearTimeout(curtain);
      curtainAt += 1;
      title.textContent = heading;
      body.textContent = text;
      lines.replaceChildren();
      for (const line of listening) {
        const item = document.createElement('li');
        item.textContent = line;
        lines.appendChild(item);
      }
      go.textContent = confirmLabel;
      back.textContent = takeBackLabel;
      back.hidden = single;
      dialog.hidden = false;
      root.classList.add('is-guard');
      // The frame lets the sheet's transition play.
      requestAnimationFrame(() => {
        if (settle !== null) dialog.classList.add('is-open');
      });
      return new Promise((resolve) => {
        settle = resolve;
      });
    },
  };
}

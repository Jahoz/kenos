// The guards' quiet dialog (anonymity_warning.dart, care_moment.dart): a
// title, a body, the lines that listen when there are any, and two
// doors — go on anyway, or take the thought back. It never quotes what
// was written: the words are the author's, the resources belong to
// everyone. The same stage carries the reports' question (reveal_sheet,
// _reportEcho): a title, a body, the reasons as doors, a way back.

// The sheet takes 550 ms to go (styles.css).
const CURTAIN_MS = 550;

// A door of the report: the value it resolves with, the word on it.
export interface GuardChoice {
  readonly value: string;
  readonly label: string;
}

// The stage's full question, as open() takes it. `choices` makes it a
// report: the reasons as doors, and a cancel — it then resolves with
// the chosen value, or false on the way back.
interface GuardOpenSpec {
  readonly heading: string;
  readonly text: string;
  readonly listening?: readonly string[] | undefined;
  readonly choices?: readonly GuardChoice[] | undefined;
  readonly confirmLabel?: string | undefined;
  readonly takeBackLabel?: string | undefined;
  readonly cancelLabel?: string | undefined;
}

// A yes/no question: confirm, or take the thought back (or a single
// door only — the reader's REVENIR AU VIDE).
export interface GuardConfirm {
  readonly title: string;
  readonly body: string;
  readonly lines?: readonly string[] | undefined;
  readonly confirmLabel: string;
  readonly takeBackLabel: string;
  readonly single?: boolean | undefined;
}

// A report's question: the reasons as doors, and a cancel.
export interface GuardChoose {
  readonly title: string;
  readonly body: string;
  readonly choices: readonly GuardChoice[];
  readonly cancelLabel: string;
}

// The dialog the sheets share: open tells whether a question stands.
export interface Guards {
  readonly open: boolean;
  /** Échap, the system's back: the thought is taken back. */
  takeBack(): void;
  /** Resolves true on the confirming door, false on the way back. */
  confirm(spec: GuardConfirm): Promise<string | boolean>;
  /** Resolves with the chosen value, false on ANNULER or Échap. */
  choose(spec: GuardChoose): Promise<string | boolean>;
}

export function createGuards(root: HTMLElement): Guards {
  const dialog = document.getElementById('guard-dialog') as HTMLElement;
  const title = document.getElementById('guard-title') as HTMLElement;
  const body = document.getElementById('guard-body') as HTMLElement;
  const lines = document.getElementById('guard-lines') as HTMLElement;
  const options = document.getElementById('guard-options') as HTMLElement;
  const go = document.getElementById('guard-go') as HTMLButtonElement;
  const back = document.getElementById('guard-back') as HTMLButtonElement;
  let settle: ((answer: string | boolean) => void) | null = null;
  let curtain = 0;
  let curtainAt = 0;

  function close(answer: string | boolean): void {
    if (settle === null) return;
    const done = settle;
    settle = null;
    dismiss();
    done(answer);
  }

  // The sheet takes its time to go; a dialog opened again before it is
  // gone must not be hidden by the curtain of the one before.
  function dismiss(): void {
    dialog.classList.remove('is-open');
    root.classList.remove('is-guard');
    clearTimeout(curtain);
    const at = ++curtainAt;
    curtain = window.setTimeout(() => {
      if (at === curtainAt) dialog.hidden = true;
    }, CURTAIN_MS);
  }

  go.onclick = () => close(true);
  back.onclick = () => close(false);

  // Fills the stage with the next question and opens it. `choices`
  // makes it a report: the reasons as doors, and a cancel — it then
  // resolves with the chosen value, or false on the way back.
  function open({ heading, text, listening = [], choices = [], confirmLabel, takeBackLabel, cancelLabel }: GuardOpenSpec): Promise<string | boolean> {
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
    options.replaceChildren();
    for (const choice of choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'door ghost';
      button.textContent = choice.label;
      button.onclick = () => close(choice.value);
      options.appendChild(button);
    }
    const wayBack = cancelLabel !== undefined ? cancelLabel : takeBackLabel;
    go.textContent = confirmLabel ?? '';
    go.hidden = confirmLabel === undefined;
    back.textContent = wayBack ?? '';
    back.hidden = wayBack === undefined;
    dialog.hidden = false;
    root.classList.add('is-guard');
    // The frame lets the sheet's transition play.
    requestAnimationFrame(() => {
      if (settle !== null) dialog.classList.add('is-open');
    });
    return new Promise((resolve) => {
      settle = resolve;
    });
  }

  return {
    get open(): boolean {
      return settle !== null;
    },

    // Échap, the system's back: the thought is taken back.
    takeBack(): void {
      close(false);
    },

    // Resolves true on the confirming door, false on the way back. With
    // `single`, one door only — the reader's REVENIR AU VIDE.
    confirm({ title: heading, body: text, lines: listening = [], confirmLabel, takeBackLabel, single = false }: GuardConfirm): Promise<string | boolean> {
      return open({ heading, text, listening, confirmLabel, takeBackLabel: single ? undefined : takeBackLabel });
    },

    // A report's question: resolves with the chosen value, false on
    // ANNULER or Échap.
    choose({ title: heading, body: text, choices, cancelLabel }: GuardChoose): Promise<string | boolean> {
      return open({ heading, text, choices, cancelLabel });
    },
  };
}

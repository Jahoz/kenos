// What the Dart probe answered (poc/sky3d/parity/dart_seal_probe_test.dart),
// captured by hand the 30/12/2026 — seal.probe.test.ts says how the round
// trip is re-run. The known answers are fixed for good; the seals and the
// media are one run's, under keys drawn at random.
export interface DartSeal {
  readonly text: string;
  readonly key: string;
  readonly payload: string;
}

export interface DartMediaSeal {
  readonly key: string;
  readonly clear: string;
  readonly blob: string;
}

export const DART_SEAL_PARITY: {
  // The real `EchoCipher.seal`, on the short probe texts.
  readonly dartSeals: readonly DartSeal[];
  // The real `EchoCipher.sealBytesWithKey`, under each text's key.
  readonly dartMedia: readonly DartMediaSeal[];
  // The probe texts sealed under the fixed key and nonce, one payload
  // (base64) per text, in the probe's order.
  readonly knownAnswers: readonly string[];
  // `EchoCipher.openOrNull` on a known answer whose last byte was flipped.
  readonly tamperedDead: boolean;
} = {
  dartSeals: [
    { text: '', key: 'RQwQKI//LtTM6NyxDaZjwFOTAVWwFW6gqIweHbg5KNc=', payload: 'R4TgGliWDCGb8LwLgtbcvygqvIcoCG/dGtPwRw==' },
    {
      text: 'Je souris toute la journée puis je pleure dans le métro.',
      key: '+W1RDqWJQ0pVbTV2YiZtzAaOHpig3vU16ixHuOvQn1A=',
      payload: 'bi8AUsXkM33SfvC8Nr6A6e/5ULRh0PH7YWpghedrqTGAwlVuAS6XIVaKvWeEf4cpiAwM4xu8fBR8N3YCSO658npmUyDL6O+Ynz2RkmtUjpbhaMzzU7E=',
    },
    {
      text: 'Éàçœ«» — ’ “ ”',
      key: 'nM5G2v0a0EPAKPjrQG1Pb44CZytvgAjW/rcdEqxMNTw=',
      payload: 'GA/6zRp/aMvLXi4fscou+5kY2GoLI26kD11hhl8wx2oXEZDocZrgyKkpcJICh8ctlrYmpuMCDWs=',
    },
    {
      text: 'une ligne\nune autre\r\net la fin',
      key: 'FpCnmkxAimBOX+9L72+B/uz4vaT45j+1c2mR/lIpHqQ=',
      payload: 'tbEWFYTksY2gfk2oG1gi05F6H8CFVHhNlRFG8vzW1LYExUUne1Bl+IFSipBST22yn3oUh91Jz1uBGg==',
    },
    {
      text: '🪶 🌒 éther',
      key: 'haMq9SPDgZNNnMBsy53g1ZeQTHf+f6EmNVka17fbX0g=',
      payload: 'KGijPjg6cnao0KGWjZ5Zl+IxZVBdA9PNVFI5cMStfbiXxdT7UiF6Co1ZtHg=',
    },
  ],
  dartMedia: [
    { key: 'RQwQKI//LtTM6NyxDaZjwFOTAVWwFW6gqIweHbg5KNc=', clear: 'Ynl0ZXM6', blob: 'a5kIvDfhVfPil8cB7Hjz9sy3XExAhcPez1KhTQCLMpCtnQ==' },
    {
      key: '+W1RDqWJQ0pVbTV2YiZtzAaOHpig3vU16ixHuOvQn1A=',
      clear: 'Ynl0ZXM6SmUgc291cmlzIHRvdXRlIGxhIGpvdXJuw6llIHB1aXMgamUgcGxldXJlIGRhbnMgbGUgbcOpdHJvLg==',
      blob: 'NTrMC9kUJyA6l1jCCCm2SV5GtOzwoyeBNPS3+lCl4zUOkSc5fHtCsrFagDOoWMb6Npu2W0GvJHSNUpDXm6Evy5n/5D9X7l6IZMfQmp1Lo0Od8WAtvO8xC7dS9Ns=',
    },
    {
      key: 'nM5G2v0a0EPAKPjrQG1Pb44CZytvgAjW/rcdEqxMNTw=',
      clear: 'Ynl0ZXM6w4nDoMOnxZPCq8K7IOKAlCDigJkg4oCcIOKAnQ==',
      blob: 'hHYxc8VV6mwzGyNKTHiIg2Yq2Tzg2SF3V+Txhsi44i++czLoD8cQHFCSxc2hei3RAkcBjHxgj6sTiuHKNXY=',
    },
    {
      key: 'FpCnmkxAimBOX+9L72+B/uz4vaT45j+1c2mR/lIpHqQ=',
      clear: 'Ynl0ZXM6dW5lIGxpZ25lCnVuZSBhdXRyZQ0KZXQgbGEgZmlu',
      blob: 'Y02svAIl5cY6rGkxjv/4mDiF77PJ0eyAOENXo0t3QsRC2Sm0ULrQoo/t5H8Ypfx5TQ+6FCJ7Om9l8SJDE6LBgw==',
    },
    {
      key: 'haMq9SPDgZNNnMBsy53g1ZeQTHf+f6EmNVka17fbX0g=',
      clear: 'Ynl0ZXM68J+qtiDwn4ySIMOpdGhlcg==',
      blob: 'D9QEd8IDQ7feF/qtrvnerPaxrVLr6MvU1dqHCXyXxrcA5Y0oBziZbtaCQhlKbuOsNuE=',
    },
  ],
  knownAnswers: [
    'oKGio6SlpqeoqaqrXGmWJa9Lk6D4IgoqYRnF0A==',
    'oKGio6SlpqeoqaqrrH1cXiq+cNYRRfO8cg6l/hzNeXr9wjACX6dDpg/eHHLyHCLf3042SC35JKxoFPDZK35mJaF5bgwucPm0/FmiJb+lc4zrR2iM95k=',
    'oKGio6SlpqeoqaqrJZG/jYZsxyygzkVoJ5hASlBO2YmyVcLwvOymG8K3ImHb2SL7JpnGF2z0IN4=',
    'oKGio6Slpqeoqaqrk3YZDSmiZdEHb/K9YlqhqwTePB2Y0jZM8G8G4BbFTFou13524Ck2nCAR1kHd+A==',
    'oKGio6SlpqeoqaqrFofWm2U7nTPwRUR6cxKlrIx8fsMH7/eyvrfqzBP1URQ=',
    'oKGio6SlpqeoqaqrnmAEVT2zescaHf+rfwK4pgjUIWjqzzoU5HZe/gfTDXmqDj+H11orRSfkfLBxAvuBP2M+MBqoYgY5JnMm3Aj9yMzE/RdI3ZyYjJqHYPe2tMK1c9PcvbnhApYNRuLJ4jXs9/xT03vW9+Pmo34o/fCVUFwoGdamTeNEV7em3MwtijW9acgHqzr4b08hhvNqMumu8KHVE8aogvSFtcWN179MU75gZ8nOEjhu+nJTWheqzpkPXoXgeh7WRvr6DkEk+mcvTE40sRipw5WLJTi3MVxKzSqRnJBHG6DAlbkgnSW+oh8QKUpZwRWhR7jEOic6czgHc8W6R/EqCP8T1dUSHUtQ6m9Hsf+XtNqYHtsv/R9DFKtAaXIow8K7UvOQWK0q8WIZf0f0gS2a2UM=',
    'oKGio6SlpqeoqaqrlGoOXze5cM0QF/WhdQiyrALeK2LgxTAe7nxU9A3ZB3OgBDWN3VAhTy3udrp7CPGLNWk0OhCiaAwzLHks1gL3wsbO9x1C15aShpCNav28vsi/ednWt7PrCJwHTOjD6D/m/fZZ2XHc/ensqXQi9/qfWlYiE9ysR+lOXb2s1sYngD+3Y8INoTDyZUUrjPka5Ud/6LV25WBsAdkjWStG',
  ],
  tamperedDead: true,
};

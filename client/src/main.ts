// The V4 web client's entry — a scaffold for now: the page names itself
// and the law it carries. The sky comes with phase 1
// (docs/PORT_WEB_V4.md).
import { REVISION } from 'three';

import { SKY_LAW_STAMP } from './law/stamp.js';

const root = document.querySelector('#app');
if (root === null) {
  throw new Error('The sky has no page to stand on.');
}
root.textContent = `KENOS — CLIENT WEB V4 · LOI ${SKY_LAW_STAMP} · THREE ${REVISION}`;

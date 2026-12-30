// A shader compiles only in the browser: node never sees it, and a
// shader that fails takes its whole painter with it — the console
// carries the error, the sky carries nothing. The hearth's shader once
// wore `half` as a name (a word GLSL keeps for itself) and the nebula
// fell silent on the page while every test stayed green. This is the
// one failure the suite can see before a traveller does.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// GLSL ES 1.00, appendix A — the plain words kept for later, never a
// name (the vector and sampler shapes kept there are typed too rarely
// to be worn by mistake; a plain English word is the real risk).
const RESERVED = [
  'asm', 'cast', 'class', 'default', 'double', 'enum', 'extern', 'external', 'filter', 'fixed', 'goto',
  'half', 'inline', 'input', 'interface', 'long', 'namespace', 'noinline', 'output', 'packed', 'public',
  'short', 'sizeof', 'static', 'switch', 'template', 'this', 'typedef', 'union', 'unsigned', 'using',
  'volatile',
];
const RESERVED_WORD = new RegExp(`\\b(${RESERVED.join('|')})\\b`, 'g');

const skyDirectory = new URL('./', import.meta.url);
const shaderSources = readdirSync(skyDirectory)
  .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts') && !name.endsWith('.d.ts'))
  .flatMap((name) => {
    const source = readFileSync(new URL(name, skyDirectory), 'utf8');
    const templates = source.matchAll(/\/\* glsl \*\/\s*`([^`]*)`/g);
    return [...templates].map((match) => ({ file: `src/sky/${name}`, glsl: match[1] ?? '' }));
  });

describe('the sky\'s shaders', () => {
  it('are found — the scan reads what the sky hands the GPU', () => {
    expect(shaderSources.length).toBeGreaterThanOrEqual(8);
    expect(shaderSources.map((shader) => shader.file)).toContain('src/sky/nebula.ts');
  });

  it('never wear a word GLSL reserves — a name like `half` silences the whole painter', () => {
    const offenders = shaderSources.flatMap(({ file, glsl }) => {
      const code = glsl.replace(/\/\*[^]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
      const words = [...new Set((code.match(RESERVED_WORD) ?? []).map((word) => word.toLowerCase()))];
      return words.map((word) => `${file}: ${word}`);
    });
    expect(offenders).toEqual([]);
  });
});

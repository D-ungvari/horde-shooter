/**
 * The game has no build step, so nothing but this checks that every import
 * points at a file that exists and a name it exports. (The first version of
 * this project shipped broken for exactly that reason.)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const files = readdirSync(join(root, 'src'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => join(root, 'src', f));

const exportsOf = (file) => {
    const s = readFileSync(file, 'utf8');
    const names = new Set([...s.matchAll(/export\s+(?:async\s+)?(?:const|let|function\*?|class)\s+(\w+)/g)].map((m) => m[1]));
    for (const m of s.matchAll(/export\s*\{([^}]*)\}/g)) for (const n of m[1].split(',')) { const k = n.trim().split(/\s+as\s+/).pop(); if (k) names.add(k); }
    for (const m of s.matchAll(/export const ([^=;]*=[^;]*);/g)) for (const n of m[1].matchAll(/(?:^|,\s*)(\w+)\s*=/g)) names.add(n[1]);
    return names;
};

test('every import resolves to an existing file and export', () => {
    assert.ok(files.length > 30);
    for (const file of files) {
        const s = readFileSync(file, 'utf8');
        for (const m of s.matchAll(/import\s*(?:\{([^}]*)\}\s*from\s*)?['"]([^'"]+)['"]/g)) {
            assert.ok(m[2].startsWith('.'), `${file}: "${m[2]}" is not a relative import`);
            const target = resolve(dirname(file), m[2]);
            assert.ok(existsSync(target), `${file} imports missing file ${m[2]}`);
            if (!m[1]) continue;
            const names = exportsOf(target);
            for (const n of m[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean)) assert.ok(names.has(n), `${file} imports ${n}, which ${m[2]} does not export`);
        }
    }
});

test('the simulation never touches the browser', () => {
    for (const file of files.filter((f) => /src.(sim|core|data)./.test(f))) {
        const s = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
        assert.doesNotMatch(s, /\b(document|window|localStorage|performance|Date\.now|Math\.random)\b/, file);
    }
});

test('files referenced by index.html and style.css exist', () => {
    const refs = [...readFileSync(join(root, 'index.html'), 'utf8').matchAll(/(?:src|href)="([^"#]+)"/g), ...readFileSync(join(root, 'style.css'), 'utf8').matchAll(/url\(([^)]+)\)/g)];
    assert.ok(refs.length > 4);
    for (const m of refs) assert.ok(existsSync(join(root, m[1])), m[1]);
});

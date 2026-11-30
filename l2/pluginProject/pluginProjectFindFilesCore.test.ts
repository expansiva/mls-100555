/// <mls fileReference="_100555_/l2/pluginProject/pluginProjectFindFilesCore.test.ts" enhancement="_blank" />

import assert from 'node:assert/strict';
import test from 'node:test';

import {
    buildMatcher,
    candidateFiles,
    displayPath,
    runLimited,
    searchContent,
    splitByRanges,
    type IStorFileLike,
} from '/_100555_/l2/pluginProject/pluginProjectFindFilesCore.js';

const TEXT = { regex: false, caseSensitive: false };
const REGEX = { regex: true, caseSensitive: false };

function file(project: number, folder: string, shortName: string, extension: string, status = 'nochange'): IStorFileLike {
    return { project, level: 2, folder, shortName, extension, status };
}

test('texto vazio não pesquisa (antes casava com tudo)', () => {
    const m = buildMatcher('', TEXT);
    assert.equal(m.ok, false);
    assert.equal(m.reason, 'empty');
    assert.deepEqual(searchContent('qualquer coisa', m), { matches: [], total: 0 });
});

test('regex inválida avisa em vez de virar busca de texto', () => {
    const m = buildMatcher('(abc', REGEX);
    assert.equal(m.ok, false);
    assert.equal(m.reason, 'invalid');
    assert.ok(m.error && m.error.length > 0);
});

test('texto comum é literal: ponto e parênteses não são regex', () => {
    const m = buildMatcher('a.b(', TEXT);
    assert.deepEqual(m.ranges('axb( a.b('), [[5, 9]]);
});

test('maiúsculas: ignora por padrão, respeita quando pedido', () => {
    assert.deepEqual(buildMatcher('foo', TEXT).ranges('Foo foo'), [[0, 3], [4, 7]]);
    assert.deepEqual(buildMatcher('foo', { regex: false, caseSensitive: true }).ranges('Foo foo'), [[4, 7]]);
});

test('regex sem barras, várias ocorrências na mesma linha; padrão vazio não trava', () => {
    assert.deepEqual(buildMatcher('\\d+', REGEX).ranges('a1 b22 c333'), [[1, 2], [4, 6], [8, 11]]);
    assert.deepEqual(buildMatcher('x*', REGEX).ranges('abxxc'), [[2, 4]]);
});

test('linhas com CRLF: número e coluna 1-based, total conta todas', () => {
    const r = searchContent('one\r\ntwo two\r\nthree', buildMatcher('two', TEXT));
    assert.equal(r.total, 2);
    assert.deepEqual(r.matches, [{ line: 2, column: 1, text: 'two two', ranges: [[0, 3], [4, 7]] }]);
});

test('limite por arquivo guarda as primeiras linhas, total segue contando', () => {
    const content = Array.from({ length: 5 }, () => 'hit').join('\n');
    const r = searchContent(content, buildMatcher('hit', TEXT), 2);
    assert.equal(r.matches.length, 2);
    assert.equal(r.total, 5);
});

test('linha longa é cortada em volta do achado, com as faixas deslocadas', () => {
    const line = 'a'.repeat(500) + 'NEEDLE' + 'b'.repeat(500);
    const r = searchContent(line, buildMatcher('needle', TEXT));
    const m = r.matches[0];
    assert.equal(m.column, 501);
    assert.ok(m.text.startsWith('…') && m.text.endsWith('…'));
    const [a, b] = m.ranges[0];
    assert.equal(m.text.slice(a, b), 'NEEDLE');
});

test('candidatos: projeto exato, extensão exata, sem apagados, ordenados', () => {
    const files: Record<string, IStorFileLike> = {
        z: file(102047, 'tarefas', 'page11', '.ts'),
        a: file(102047, 'tarefas', 'page11', '.defs.ts'),
        b: file(102047, 'tarefas', 'gone', '.ts', 'deleted'),
        c: file(1020470, 'x', 'other', '.ts'),
        d: file(10204, 'x', 'other', '.ts'),
        e: file(102027, 'lib', 'base', '.ts'),
    };
    assert.deepEqual(candidateFiles(files, { projects: [102047], extensions: ['.ts'] }), ['z']);
    assert.deepEqual(candidateFiles(files, { projects: [102047, 102027], extensions: ['.ts', '.defs.ts'] }), ['a', 'e', 'z']);
    assert.deepEqual(candidateFiles(files, { projects: [102047], extensions: [] }), []);
});

test('pedaços para <mark>', () => {
    assert.deepEqual(splitByRanges('abcdef', [[1, 3], [4, 5]]), [
        { text: 'a', hit: false },
        { text: 'bc', hit: true },
        { text: 'd', hit: false },
        { text: 'e', hit: true },
        { text: 'f', hit: false },
    ]);
    assert.deepEqual(splitByRanges('abc', []), [{ text: 'abc', hit: false }]);
});

test('concorrência limitada e parada no cancelamento', async () => {
    let inFlight = 0;
    let peak = 0;
    const done: number[] = [];
    await runLimited([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 3, async n => {
        inFlight++;
        peak = Math.max(peak, inFlight);
        await new Promise(r => setTimeout(r, 1));
        done.push(n);
        inFlight--;
    });
    assert.equal(peak, 3);
    assert.equal(done.length, 10);

    const seen: number[] = [];
    await runLimited([1, 2, 3, 4, 5, 6], 1, async n => { seen.push(n); }, () => seen.length >= 2);
    assert.deepEqual(seen, [1, 2]);
});

test('caminho de exibição', () => {
    assert.equal(displayPath(file(102047, 'tarefas', 'page11', '.defs.ts')), '102047 / tarefas / page11.defs.ts');
    assert.equal(displayPath(file(102047, '', 'designSystem', '.ts')), '102047 / designSystem.ts');
});

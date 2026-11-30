/// <mls fileReference="_100555_/l2/pluginProject/pluginProjectUsageCore.test.ts" enhancement="_blank" />

import assert from 'node:assert/strict';
import test from 'node:test';

import {
    countByExtension,
    countByModule,
    countFilesByLevel,
    fileDates,
    latestDate,
    levelSeries,
    pendingChanges,
    testCoverage,
    weeklyActivity,
    levelShares,
    relativeTime,
    summarizeDesignSystems,
    summarizeLanguages,
    summarizeModules,
    type IStorFileLike,
} from '/_100555_/l2/pluginProject/pluginProjectUsageCore.js';

function file(project: number, level: number, folder: string, shortName: string, extension: string, extra: Partial<IStorFileLike> = {}): IStorFileLike {
    return { project, level, folder, shortName, extension, status: 'nochange', ...extra };
}

// One component with every companion, a deleted file, l1/l4 data, and a neighbour project whose id
// shares the prefix — the cases the old count got wrong.
const FILES: Record<string, IStorFileLike> = {
    a: file(102047, 2, 'tarefas', 'page11', '.ts', { updatedAt: '2026-11-20T10:00:00Z' }),
    b: file(102047, 2, 'tarefas', 'page11', '.defs.ts'),
    c: file(102047, 2, 'tarefas', 'page11', '.test.ts'),
    d: file(102047, 2, 'tarefas', 'page11', '.less'),
    e: file(102047, 2, 'tarefas', 'page11', '.html'),
    f: file(102047, 2, '', 'designSystem', '.ts', { updatedAt: '2026-11-25T08:00:00Z' }),
    g: file(102047, 2, 'tarefas', 'gone', '.ts', { status: 'deleted', updatedAt: '2026-11-29T00:00:00Z' }),
    h: file(102047, 1, 'tarefas/layer_1_external', 'controller', '.ts'),
    i: file(102047, 1, 'tarefas', 'defs', '.json'),
    j: file(102047, 4, 'tarefas', 'state', '.json'),
    k: file(102047, 4, 'tarefas', 'state2', '.json'),
    l: file(1020470, 2, 'x', 'other', '.ts', { updatedAt: '2026-11-30T00:00:00Z' }),
    m: file(10204, 2, 'x', 'other', '.ts'),
    // same shortName, other folder: a different source
    n: file(102047, 2, 'compras', 'page11', '.ts'),
};

test('um componente com todas as variantes conta uma vez; deletado e outro projeto ficam fora', () => {
    const counts = countFilesByLevel(FILES, 102047);
    assert.deepEqual(counts.levels, [
        { level: 1, sources: 1, data: 1 },
        { level: 2, sources: 3, data: 0 },
        { level: 4, sources: 0, data: 2 },
    ]);
    assert.equal(counts.sources, 4);
    assert.equal(counts.data, 3);
    assert.equal(counts.total, 7);
});

test('projeto sem arquivos devolve zero', () => {
    assert.deepEqual(countFilesByLevel(FILES, 999999), { levels: [], sources: 0, data: 0, total: 0 });
    assert.deepEqual(countFilesByLevel({}, 102047).total, 0);
});

test('datas: updatedAt vivo do projeto, senão o que dateOf sabe; deletado e vizinho ficam fora', () => {
    const dates = fileDates(FILES, 102047, f => (f.shortName === 'controller' ? '20261101093000' : undefined));
    assert.deepEqual(dates.sort(), ['2026-11-01T09:30:00.000Z', '2026-11-20T10:00:00.000Z', '2026-11-25T08:00:00.000Z']);
    assert.equal(latestDate(dates, '2020-01-01T00:00:00Z'), '2026-11-25T08:00:00.000Z');
});

test('última data cai no fallback quando não há datas', () => {
    assert.equal(latestDate([], '2026-10-01T12:00:00Z'), '2026-10-01T12:00:00.000Z');
    assert.equal(latestDate(['lixo'], 'not a date'), undefined);
    assert.equal(latestDate([]), undefined);
});

test('atividade semanal: janelas de 7 dias terminando em now, mais antigas descartadas', () => {
    const now = Date.parse('2026-11-30T12:00:00Z');
    const weeks = weeklyActivity(['2026-11-30T11:00:00Z', '2026-11-29T00:00:00Z', '2026-11-20T00:00:00Z', '2026-12-05T00:00:00Z', '2025-01-01T00:00:00Z', 'x'], now, 4);
    assert.deepEqual(weeks.map(w => w.count), [0, 0, 1, 3]);
    assert.equal(weeks[3].start, '2026-11-23T12:00:00.000Z');
});

test('pendências locais por status, só do projeto', () => {
    assert.deepEqual(pendingChanges({
        a: file(1, 2, '', 'a', '.ts', { status: 'changed' }),
        b: file(1, 2, '', 'b', '.ts', { status: 'new' }),
        c: file(1, 2, '', 'c', '.ts', { status: 'deleted' }),
        d: file(1, 2, '', 'd', '.ts', { status: 'nochange' }),
        e: file(2, 2, '', 'e', '.ts', { status: 'changed' }),
    }, 1), { changed: 1, created: 1, renamed: 0, deleted: 1, total: 3 });
});

test('extensões: só arquivos vivos, mais frequente primeiro', () => {
    assert.deepEqual(countByExtension(FILES, 102047).slice(0, 2), [
        { extension: '.ts', count: 4 },
        { extension: '.json', count: 3 },
    ]);
});

test('cobertura de testes: .ts com .test.ts do mesmo nome e pasta', () => {
    assert.deepEqual(testCoverage(FILES, 102047), { components: 4, tested: 1, percent: 25 });
    assert.deepEqual(testCoverage({}, 1), { components: 0, tested: 0, percent: 0 });
});

test('por módulo: primeira pasta = módulo, por camada; fora de módulo não conta', () => {
    const counts = countByModule(FILES, 102047, ['tarefas', 'compras', 'vazio']);
    assert.deepEqual(counts, { tarefas: { 1: 2, 2: 5, 4: 2 }, compras: { 2: 1 }, vazio: {} });
    assert.deepEqual(countByModule(FILES, 102047, ['constructor']), { constructor: {} });
});

test('cor fixa por camada', () => {
    assert.equal(levelSeries(1), 'series-1');
    assert.equal(levelSeries(4), 'series-3');
    assert.equal(levelSeries(0), 'neutral');
    assert.equal(levelSeries(99), 'neutral');
});

test('módulos: nome e backend; entradas sem nome e config sem modules', () => {
    const config = { modules: [{ moduleName: 'tarefas', backend: { routeKeys: ['a', 'b'] } }, { moduleName: 'compras' }, { backend: {} }, null] };
    assert.deepEqual(summarizeModules(config), [
        { name: 'tarefas', hasBackend: true, routes: 2 },
        { name: 'compras', hasBackend: false, routes: 0 },
    ]);
    assert.deepEqual(summarizeModules({}), []);
    assert.deepEqual(summarizeModules(undefined), []);
});

test('idiomas: código e nome, nome cai no código', () => {
    const config = { languages: [{ language: 'en', name: 'English', path: '/' }, { language: 'pt' }, { name: 'sem código' }] };
    assert.deepEqual(summarizeLanguages(config), [
        { code: 'en', name: 'English' },
        { code: 'pt', name: 'pt' },
    ]);
    assert.deepEqual(summarizeLanguages({ languages: 'en' }), []);
});

test('design systems: ordem do arquivo, sem repetidos; padrão = isDefault, senão dsIndex 1, senão o primeiro', () => {
    assert.deepEqual(summarizeDesignSystems([
        { themeName: 'Default', dsIndex: '0' },
        { themeName: 'Canteiro', dsIndex: '1' },
        { themeName: 'canteiro', dsIndex: '2' },
        { themeName: '  ' },
    ]), [
        { name: 'Default', isDefault: false },
        { name: 'Canteiro', isDefault: true },
    ]);
    assert.deepEqual(summarizeDesignSystems([
        { themeName: 'A', dsIndex: '1' },
        { themeName: 'B', dsIndex: '2', isDefault: true },
    ]).map(d => d.isDefault), [false, true]);
    assert.deepEqual(summarizeDesignSystems([{ themeName: 'Só', dsIndex: '7' }]), [{ name: 'Só', isDefault: true }]);
    assert.deepEqual(summarizeDesignSystems(undefined), []);
});

test('proporção por camada soma 100', () => {
    const shares = levelShares([
        { level: 1, sources: 1, data: 0 },
        { level: 2, sources: 1, data: 0 },
        { level: 4, sources: 1, data: 0 },
    ]);
    assert.equal(shares.reduce((s, x) => s + x.percent, 0), 100);
    assert.deepEqual(levelShares([{ level: 1, sources: 0, data: 0 }]), [{ level: 1, count: 0, percent: 0 }]);
});

test('tempo relativo', () => {
    const now = Date.parse('2026-11-30T12:00:00Z');
    assert.equal(relativeTime('2026-11-28T12:00:00Z', now, 'en'), '2 days ago');
    assert.equal(relativeTime('2026-11-30T11:59:50Z', now, 'en'), 'this minute');
    assert.equal(relativeTime(undefined, now, 'en'), '');
});

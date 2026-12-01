/// <mls fileReference="_100555_/l2/tour/tours.test.ts" enhancement="_blank" />
// The tours of this project's panels: every anchor marked in its panel, offered once, reopened by the "?", the ids with
// the project prefix, and every word in both catalogs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (name: string): string => readFileSync(new URL(name, import.meta.url), 'utf8').replace(/\r\n/gu, '\n');

test('every tour id carries the project prefix, and every word is in both catalogs', () => {
  const tours = read('tours.ts');
  const ids = [...tours.matchAll(/^ {2}id: '([^']+)',$/gmu)].map(m => m[1]);
  assert.ok(ids.length >= 1);
  for (const id of ids) assert.match(id, /^100555-[A-Za-z]+$/u, id);
  assert.equal(new Set(ids).size, ids.length);
  const messages = read('tourMessages.ts');
  for (const key of new Set([...tours.matchAll(/'(tour\.[\w.]+)'/gu)].map(m => m[1]))) {
    assert.equal(messages.split(`'${key}':`).length - 1, 2, key);
  }
});

test('the Explore tour: every anchor marked in pluginExploreList2, offered once, reopened by the "?"', () => {
  const tours = read('tours.ts');
  const start = tours.indexOf('export const EXPLORE_TOUR');
  const anchors = [...tours.slice(start, tours.indexOf('\n};', start)).matchAll(/data-tour="([\w-]+)"/gu)].map(m => m[1]);
  assert.equal(anchors.length, 6);
  const panel = read('../pluginExplore/pluginExploreList2.ts');
  for (const anchor of anchors) assert.ok(panel.includes(`data-tour="${anchor}"`) || panel.includes(`'${anchor}'`), anchor);
  assert.ok(panel.includes('offerTour(EXPLORE_TOUR,') && panel.includes('.tour=${EXPLORE_TOUR}'));
  assert.ok(panel.includes("from '/_102027_/l2/tour/tour.js'") && panel.includes("import '/_102027_/l2/tour/tourHelp.js'"));
});

test('the Find in Files tour: every anchor marked in the plugin, offered once, reopened by the "?"', () => {
  const tours = read('tours.ts');
  const start = tours.indexOf('export const FIND_FILES_TOUR');
  const anchors = [...tours.slice(start, tours.indexOf('\n};', start)).matchAll(/data-tour="([\w-]+)"/gu)].map(m => m[1]);
  assert.equal(anchors.length, 7);
  const plugin = read('../pluginProject/pluginProjectFindFiles.ts');
  for (const anchor of anchors) assert.ok(plugin.includes(`data-tour="${anchor}"`) || plugin.includes(`'${anchor}'`), anchor);
  assert.ok(plugin.includes('.tour=${FIND_FILES_TOUR}'), 'the "?" in the header');
  assert.ok(plugin.includes('offerTour(FIND_FILES_TOUR, { busy: this.phase === \'searching\' })'));
  assert.ok(plugin.includes("data-tour=${this.results.length ? 'findfiles-results' : nothing}"), 'the results step only with results');
});

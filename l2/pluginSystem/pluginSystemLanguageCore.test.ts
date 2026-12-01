/// <mls fileReference="_100555_/l2/pluginSystem/pluginSystemLanguageCore.test.ts" enhancement="_blank" />

import assert from 'node:assert/strict';
import test from 'node:test';

import {
    DEFAULT_OPTION,
    FALLBACK_LANGUAGES,
    languageToApply,
    listLanguageOptions,
    parseUserSettings,
    readSavedLanguage,
    resolveLanguage,
    selectedOption,
    toStoredLanguage,
    writeSavedLanguage,
} from '/_100555_/l2/pluginSystem/pluginSystemLanguageCore.js';

test('parseUserSettings tolerates missing and broken JSON', () => {
    assert.deepEqual(parseUserSettings(null), {});
    assert.deepEqual(parseUserSettings('not json'), {});
    assert.deepEqual(parseUserSettings('[1]'), {});
    assert.deepEqual(parseUserSettings('{"language":"pt-BR","x":1}'), { language: 'pt-BR', x: 1 });
});

test('readSavedLanguage falls back to default', () => {
    assert.equal(readSavedLanguage(null), DEFAULT_OPTION);
    assert.equal(readSavedLanguage('{}'), DEFAULT_OPTION);
    assert.equal(readSavedLanguage('{"language":"  "}'), DEFAULT_OPTION);
    assert.equal(readSavedLanguage('{"language":"en-US"}'), 'en-US');
});

test('toStoredLanguage writes the tags collabInit accepts at boot', () => {
    assert.equal(toStoredLanguage('pt-br'), 'pt-BR');
    assert.equal(toStoredLanguage('pt'), 'pt-BR');
    assert.equal(toStoredLanguage('en'), 'en-US');
    assert.equal(toStoredLanguage('en_gb'), 'en-US');
    assert.equal(toStoredLanguage('es-mx'), 'es-MX');
    assert.equal(toStoredLanguage(DEFAULT_OPTION), DEFAULT_OPTION);
});

test('writeSavedLanguage keeps other fields', () => {
    const next = JSON.parse(writeSavedLanguage('{"theme":"dark","language":"en-US"}', 'pt-br'));
    assert.deepEqual(next, { theme: 'dark', language: 'pt-BR' });
    assert.deepEqual(JSON.parse(writeSavedLanguage(null, DEFAULT_OPTION)), { language: DEFAULT_OPTION });
});

test('listLanguageOptions prefers mls.sites and falls back to the legacy list', () => {
    assert.deepEqual(listLanguageOptions(['pt-br', 'en', 'pt-br']), ['pt-br', 'en']);
    assert.deepEqual(listLanguageOptions([]), [...FALLBACK_LANGUAGES]);
    assert.deepEqual(listLanguageOptions(undefined), [...FALLBACK_LANGUAGES]);
});

test('resolveLanguage matches exact tag, then primary subtag', () => {
    const languages = ['pt-br', 'en'];
    assert.equal(resolveLanguage(languages, 'pt-BR'), 'pt-br');
    assert.equal(resolveLanguage(languages, 'en-US'), 'en');
    assert.equal(resolveLanguage(languages, 'es'), undefined);
    assert.equal(resolveLanguage(languages, DEFAULT_OPTION), undefined);
});

test('languageToApply uses saved, then browser, then first', () => {
    const languages = ['pt-br', 'en'];
    assert.equal(languageToApply(languages, 'en-US', 'pt-BR'), 'en');
    assert.equal(languageToApply(languages, DEFAULT_OPTION, 'en-GB'), 'en');
    assert.equal(languageToApply(languages, DEFAULT_OPTION, 'fr-FR'), 'pt-br');
    assert.equal(languageToApply(languages, 'es-MX', 'fr'), 'pt-br');
    assert.equal(languageToApply([], DEFAULT_OPTION, 'pt-BR'), undefined);
});

test('selectedOption maps the saved tag to an option or default', () => {
    const languages = ['pt-br', 'en'];
    assert.equal(selectedOption(languages, 'pt-BR'), 'pt-br');
    assert.equal(selectedOption(languages, 'en-US'), 'en');
    assert.equal(selectedOption(languages, 'es-MX'), DEFAULT_OPTION);
    assert.equal(selectedOption(languages, DEFAULT_OPTION), DEFAULT_OPTION);
});

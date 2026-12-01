/// <mls fileReference="_100555_/l2/pluginSystem/pluginSystemLanguage.test.ts" enhancement="_blank" />

import { IPluginTestCase, mount, cleanup, compare, query, mountAndVerify } from '/_102027_/l2/plugins/pluginTestUtils.js';
import { pluginData, PluginSystemLanguage100555 } from '/_100555_/l2/pluginSystem/pluginSystemLanguage.js';

import '/_100555_/l2/pluginSystem/pluginSystemLanguage.js'; // side-effect import: guarantees this module's top-level registration (e.g. @customElement) always runs, regardless of whether the named imports above survive compilation (TS elides imports used only as types)

const TAG = 'plugin-system--plugin-system-language-100555';

// Real key read/written by getUserLanguage()/setUserLanguage() — NOT the theme's shared
// '_100554_serviceUserSettings_theme' key, but still real localStorage, so we isolate it too.
const USER_SETTINGS_KEY = 'userSettings';

// Fired on window after a change so the user settings panel (_100554_/l2/serviceUser.ts) refreshes the row value.
const SETTINGS_CHANGED_EVENT = 'collab-user-settings-changed';

export const tests: IPluginTestCase[] = [

    // ---- browser: need real DOM/customElements ----

    { functionName: 'testSmoke', env: 'browser', params: [
        { expected: { registered: true, rendered: true } },
    ]},

    { functionName: 'testAutoPrepareGuard', env: 'browser', params: [
        { input: { autoPrepare: false }, expected: { prepareCalled: false } },
        { input: { autoPrepare: true }, expected: { prepareCalled: true } },
    ]},

    // actualLanguage is the saved choice, read from userSettings on connect ('default' when absent).
    { functionName: 'testGetUserLanguage', env: 'browser', params: [
        { input: { userSettings: null }, expected: { actualLanguage: 'default' } },
        { input: { userSettings: '{}' }, expected: { actualLanguage: 'default' } },
        { input: { userSettings: '{"language":"en-US"}' }, expected: { actualLanguage: 'en-US' } },
        { input: { userSettings: '{"language":"pt-BR"}' }, expected: { actualLanguage: 'pt-BR' } },
        { input: { userSettings: 'not json' }, expected: { actualLanguage: 'default' } },
    ]},

    // Clicking an option only marks it; Save stores the tag the boot reads, calls mls.sites.setLanguage
    // (no reload), shows the confirmation and tells the user settings panel to refresh.
    { functionName: 'testChangeUsesSites', env: 'browser', params: [
        { input: { languages: ['pt-br', 'en'], pick: 'en', navigator: false }, expected: { storedBeforeSave: null, applied: 'en', stored: 'en-US', options: ['default', 'pt-br', 'en'], checked: 'en', status: true, panelNotified: true } },
        { input: { languages: ['pt-br', 'en'], pick: 'default', navigator: true }, expected: { storedBeforeSave: null, applied: 'any', stored: 'default', options: ['default', 'pt-br', 'en'], checked: 'default', status: true, panelNotified: true } },
    ]},

    // Without runtime languages (no mls.sites list) Save sets the html lang itself, with no reload.
    { functionName: 'testSaveWithoutSites', env: 'browser', params: [
        { input: { pick: 'pt-BR' }, expected: { htmlLang: 'pt-BR', stored: 'pt-BR', options: ['default', 'pt-BR', 'en-US'] } },
    ]},

    { functionName: 'testMessageLanguage', env: 'browser', params: [
        { input: { htmlLang: 'en' }, expected: { titleText: 'Language' } },
        { input: { htmlLang: 'pt' }, expected: { titleText: 'Idioma' } },
        { input: { htmlLang: '' }, expected: { titleText: 'Language' } },
    ]},

    // ---- vscode: pure logic, no DOM involved ----
    // Note: pluginSystemLanguage.ts registers the customElement at module scope (@customElement),
    // so importing this file outside the browser requires a `customElements` stub in the vscode runner.
    // The assertion itself (pluginData.title/getSvg) doesn't use any DOM.

    { functionName: 'testPluginData', env: 'vscode', params: [
        { expected: { title: 'Language', svgHasSvgTag: true } },
    ]},
];

export async function testSmoke(testCase: { expected: any }): Promise<string> {
    try {
        const result = await mountAndVerify(TAG);
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        cleanup();
    }
}

export async function testAutoPrepareGuard(testCase: { input: { autoPrepare: boolean }; expected: any }): Promise<string> {
    try {
        let prepareCalled = false;
        // Shadow the prototype's prepare() with an own-property spy assigned before the element
        // is appended (mount() does Object.assign() before appendChild), so firstUpdated()'s
        // fire-and-forget this.prepare() call is observable without depending on init()'s internals.
        await mount<any>(TAG, {
            autoPrepare: testCase.input.autoPrepare,
            prepare: async () => { prepareCalled = true; },
        });
        const result = { prepareCalled };
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        cleanup();
    }
}

export async function testGetUserLanguage(testCase: { input: { userSettings: string | null }; expected: any }): Promise<string> {
    const previous = localStorage.getItem(USER_SETTINGS_KEY);
    try {
        if (testCase.input.userSettings === null) localStorage.removeItem(USER_SETTINGS_KEY);
        else localStorage.setItem(USER_SETTINGS_KEY, testCase.input.userSettings);
        const el = await mount<PluginSystemLanguage100555>(TAG);
        const result = { actualLanguage: el.actualLanguage };
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        cleanup();
        if (previous === null) localStorage.removeItem(USER_SETTINGS_KEY);
        else localStorage.setItem(USER_SETTINGS_KEY, previous);
    }
}

type SitesStub = {
    listLanguages: () => string[];
    setLanguage: (language: string) => void;
    getLanguage: () => string | undefined;
};

export async function testChangeUsesSites(testCase: { input: { languages: string[]; pick: string; navigator: boolean }; expected: any }): Promise<string> {
    const g = globalThis as unknown as { mls?: { sites?: SitesStub } };
    const previousMls = g.mls;
    const previousSites = previousMls?.sites;
    const previousSettings = localStorage.getItem(USER_SETTINGS_KEY);
    try {
        let applied: string | undefined;
        const stub: SitesStub = {
            listLanguages: () => testCase.input.languages,
            setLanguage: (language: string) => { applied = language; },
            getLanguage: () => applied,
        };
        if (!g.mls) g.mls = {};
        g.mls.sites = stub;
        localStorage.removeItem(USER_SETTINGS_KEY);

        let panelNotified = false;
        const onChanged = () => { panelNotified = true; };
        window.addEventListener(SETTINGS_CHANGED_EVENT, onChanged);

        const el = await mount<PluginSystemLanguage100555>(TAG);
        const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('.lang-option'));
        const options = buttons.map((button) => button.dataset.value ?? '');
        buttons.find((button) => button.dataset.value === testCase.input.pick)?.click();
        await el.updateComplete;
        const storedBeforeSave = localStorage.getItem(USER_SETTINGS_KEY);
        (query(el, '.lang-save') as HTMLButtonElement | null)?.click();
        await el.updateComplete;
        window.removeEventListener(SETTINGS_CHANGED_EVENT, onChanged);

        const stored = JSON.parse(localStorage.getItem(USER_SETTINGS_KEY) ?? '{}').language;
        const checked = el.querySelector<HTMLButtonElement>('.lang-option[aria-checked="true"]')?.dataset.value;
        const status = !!query(el, '.lang-status');
        // 'default' resolves through navigator.language, which the test cannot fix: only check that something was applied.
        const result = { storedBeforeSave, applied: testCase.input.navigator && applied ? 'any' : applied, stored, options, checked, status, panelNotified };
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        cleanup();
        if (previousSettings === null) localStorage.removeItem(USER_SETTINGS_KEY);
        else localStorage.setItem(USER_SETTINGS_KEY, previousSettings);
        if (!previousMls) delete g.mls;
        else if (previousSites === undefined) delete previousMls.sites;
        else previousMls.sites = previousSites;
    }
}

export async function testSaveWithoutSites(testCase: { input: { pick: string }; expected: any }): Promise<string> {
    const g = globalThis as unknown as { mls?: { sites?: unknown } };
    const previousMls = g.mls;
    const previousSites = previousMls?.sites;
    const previousSettings = localStorage.getItem(USER_SETTINGS_KEY);
    const previousLang = document.documentElement.lang;
    try {
        if (previousMls) delete previousMls.sites;
        localStorage.removeItem(USER_SETTINGS_KEY);

        const el = await mount<PluginSystemLanguage100555>(TAG);
        const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('.lang-option'));
        const options = buttons.map((button) => button.dataset.value ?? '');
        buttons.find((button) => button.dataset.value === testCase.input.pick)?.click();
        await el.updateComplete;
        (query(el, '.lang-save') as HTMLButtonElement | null)?.click();
        await el.updateComplete;

        const stored = JSON.parse(localStorage.getItem(USER_SETTINGS_KEY) ?? '{}').language;
        const result = { htmlLang: document.documentElement.lang, stored, options };
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        cleanup();
        document.documentElement.lang = previousLang;
        if (previousSettings === null) localStorage.removeItem(USER_SETTINGS_KEY);
        else localStorage.setItem(USER_SETTINGS_KEY, previousSettings);
        if (previousMls && previousSites !== undefined) previousMls.sites = previousSites;
    }
}

export async function testMessageLanguage(testCase: { input: { htmlLang: string }; expected: any }): Promise<string> {
    const previousLang = document.documentElement.lang;
    try {
        document.documentElement.lang = testCase.input.htmlLang;
        const el = await mount<PluginSystemLanguage100555>(TAG);
        const title = query(el, '.lang-head h3');
        const result = { titleText: (title?.textContent ?? '').trim() };
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        cleanup();
        document.documentElement.lang = previousLang;
    }
}

export async function testPluginData(testCase: { expected: any }): Promise<string> {
    const svg = pluginData.getSvg() as any;
    const svgText = Array.isArray(svg?.strings) ? svg.strings.join('') : String(svg);
    const result = {
        title: pluginData.title,
        svgHasSvgTag: svgText.includes('<svg'),
    };
    compare(result, testCase.expected);
    return JSON.stringify(result);
}

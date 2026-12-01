/// <mls fileReference="_100555_/l2/pluginSystem/pluginSystemTheme.test.ts" enhancement="_blank" />

import { IPluginTestCase, mount, cleanup, compare, mountAndVerify, query } from '/_102027_/l2/plugins/pluginTestUtils.js';
import { pluginData, PluginSystemTheme100555 } from '/_100555_/l2/pluginSystem/pluginSystemTheme.js';

import '/_100555_/l2/pluginSystem/pluginSystemTheme.js'; // side-effect import: guarantees this module's top-level registration (e.g. @customElement) always runs, regardless of whether the named imports above survive compilation (TS elides imports used only as types)

const TAG = 'plugin-system--plugin-system-theme-100555';

// Keys and marker owned by _102033_/l2/cbe/studioTheme.ts. Real localStorage and <html>, so every
// test saves and restores them. The tests run outside studio mode (marker removed), so the plugin
// works on the app theme.
const APP_THEME_KEY = 'collab_app_theme';
const STUDIO_THEME_KEY = 'collab_studio_theme';
const APP_THEME_ATTR = 'data-studio-app-theme';
const SETTINGS_CHANGED_EVENT = 'collab-user-settings-changed';

type Snapshot = { app: string | null; studio: string | null; marker: string | null; dark: boolean; dataTheme: string | null };

function takeSnapshot(): Snapshot {
    const root = document.documentElement;
    return {
        app: localStorage.getItem(APP_THEME_KEY),
        studio: localStorage.getItem(STUDIO_THEME_KEY),
        marker: root.getAttribute(APP_THEME_ATTR),
        dark: root.classList.contains('dark'),
        dataTheme: root.getAttribute('data-theme'),
    };
}

function putKey(key: string, value: string | null) {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
}

function restoreSnapshot(snapshot: Snapshot) {
    const root = document.documentElement;
    putKey(APP_THEME_KEY, snapshot.app);
    putKey(STUDIO_THEME_KEY, snapshot.studio);
    if (snapshot.marker === null) root.removeAttribute(APP_THEME_ATTR);
    else root.setAttribute(APP_THEME_ATTR, snapshot.marker);
    root.classList.toggle('dark', snapshot.dark);
    if (snapshot.dataTheme === null) root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', snapshot.dataTheme);
}

export const tests: IPluginTestCase[] = [

    // ---- browser: need real DOM/customElements ----

    { functionName: 'testSmoke', env: 'browser', params: [
        { expected: { registered: true, rendered: true } },
    ]},

    { functionName: 'testAutoPrepareGuard', env: 'browser', params: [
        { input: { autoPrepare: false }, expected: { prepareCalled: false } },
        { input: { autoPrepare: true }, expected: { prepareCalled: true } },
    ]},

    // Outside studio mode the saved choice is the app theme (collab_app_theme); none or 'default' = system.
    { functionName: 'testGetUserSettings', env: 'browser', params: [
        { input: { storedTheme: 'dark' }, expected: { actualTheme: 'dark' } },
        { input: { storedTheme: 'light' }, expected: { actualTheme: 'light' } },
        { input: { storedTheme: 'default' }, expected: { actualTheme: 'system' } },
        { input: { storedTheme: null }, expected: { actualTheme: 'system' } },
    ]},

    // Clicking only marks the option; Save writes the app theme, paints <html> with no reload and
    // tells the user settings panel to refresh.
    { functionName: 'testSaveAppTheme', env: 'browser', params: [
        { input: { startDark: true, pick: 'light' }, expected: { storedBeforeSave: null, stored: 'light', dark: false, checked: 'light', status: true, panelNotified: true } },
        { input: { startDark: false, pick: 'dark' }, expected: { storedBeforeSave: null, stored: 'dark', dark: true, checked: 'dark', status: true, panelNotified: true } },
    ]},

    // ---- vscode: pure logic, no DOM involved ----
    // Note: pluginSystemTheme.ts registers the customElement at module scope (@customElement),
    // so importing this file outside the browser requires a `customElements` stub in the vscode runner.
    // The assertion itself (pluginData.title/getSvg) doesn't use any DOM.

    { functionName: 'testPluginData', env: 'vscode', params: [
        { expected: { title: 'Theme', svgHasSvgTag: true } },
    ]},
];

export async function testSmoke(testCase: { expected: any }): Promise<string> {
    const snapshot = takeSnapshot();
    try {
        const result = await mountAndVerify(TAG);
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        cleanup();
        restoreSnapshot(snapshot);
    }
}

export async function testAutoPrepareGuard(testCase: { input: { autoPrepare: boolean }; expected: any }): Promise<string> {
    try {
        let prepareCalled = false;
        // Shadow the prototype's prepare() with an own-property spy assigned before the element
        // is appended (mount() does Object.assign() before appendChild).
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

export async function testGetUserSettings(testCase: { input: { storedTheme: string | null }; expected: any }): Promise<string> {
    const snapshot = takeSnapshot();
    try {
        document.documentElement.removeAttribute(APP_THEME_ATTR);
        putKey(APP_THEME_KEY, testCase.input.storedTheme);

        const el = await mount<PluginSystemTheme100555>(TAG);
        await el.ready;
        const result = { actualTheme: el.actualTheme };
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        cleanup();
        restoreSnapshot(snapshot);
    }
}

export async function testSaveAppTheme(testCase: { input: { startDark: boolean; pick: string }; expected: any }): Promise<string> {
    const snapshot = takeSnapshot();
    let panelNotified = false;
    const onChanged = () => { panelNotified = true; };
    try {
        const root = document.documentElement;
        root.removeAttribute(APP_THEME_ATTR);
        root.classList.toggle('dark', testCase.input.startDark);
        localStorage.removeItem(APP_THEME_KEY);
        window.addEventListener(SETTINGS_CHANGED_EVENT, onChanged);

        const el = await mount<PluginSystemTheme100555>(TAG);
        await el.ready;
        await el.updateComplete;
        el.querySelector<HTMLButtonElement>(`.theme-option[data-value="${testCase.input.pick}"]`)?.click();
        await el.updateComplete;
        const storedBeforeSave = localStorage.getItem(APP_THEME_KEY);
        (query(el, '.theme-save') as HTMLButtonElement | null)?.click();
        await el.updateComplete;

        const result = {
            storedBeforeSave,
            stored: localStorage.getItem(APP_THEME_KEY),
            dark: root.classList.contains('dark'),
            checked: el.querySelector<HTMLButtonElement>('.theme-option[aria-checked="true"]')?.dataset.value,
            status: !!query(el, '.theme-status'),
            panelNotified,
        };
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        window.removeEventListener(SETTINGS_CHANGED_EVENT, onChanged);
        cleanup();
        restoreSnapshot(snapshot);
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

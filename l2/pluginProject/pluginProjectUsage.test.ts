/// <mls fileReference="_100555_/l2/pluginProject/pluginProjectUsage.test.ts" enhancement="_blank" />

import { IPluginTestCase, mount, cleanup, compare, query, mountAndVerify } from '/_102027_/l2/plugins/pluginTestUtils.js';
import { pluginData, PluginProjectUsage } from '/_100555_/l2/pluginProject/pluginProjectUsage.js';

import '/_100555_/l2/pluginProject/pluginProjectUsage.js'; // side-effect import: guarantees this module's top-level registration (e.g. @customElement) always runs, regardless of whether the named imports above survive compilation (TS elides imports used only as types)

const TAG = 'plugin-project--plugin-project-usage-100555';

export const tests: IPluginTestCase[] = [

    // ---- browser: need real DOM/customElements ----

    { functionName: 'testSmoke', env: 'browser', params: [
        { expected: { registered: true, rendered: true } },
    ]},

    { functionName: 'testRenderRespectsScope', env: 'browser', params: [
        { input: { scope: 'dashboard' }, expected: { containerRendered: true } },
        { input: { scope: 'detail' }, expected: { containerRendered: false } },
    ]},

    // `prepare()` only reads project data (config, design systems, stor files) — no writes — so it's
    // safe to run against the real open project. We assert shape, not exact values, since the numbers
    // depend on whatever project happens to be open when the runner executes.
    { functionName: 'testPrepare', env: 'browser', params: [
        { expected: { settled: true, dataShapeOk: true } },
    ]},

    // ---- vscode: pure logic, no DOM involved ----

    { functionName: 'testPluginData', env: 'vscode', params: [
        { expected: { title: 'Usage', svgHasSvgTag: true } },
    ]},
];

export async function testSmoke(testCase: { expected: any }): Promise<string> {
    try {
        const result = await mountAndVerify(TAG, { scope: 'dashboard' });
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        cleanup();
    }
}

export async function testRenderRespectsScope(testCase: { input: { scope: string }; expected: any }): Promise<string> {
    try {
        const el = await mount<PluginProjectUsage>(TAG, { scope: testCase.input.scope as any });
        const result = { containerRendered: !!query(el, '.usage') };
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        cleanup();
    }
}

export async function testPrepare(testCase: { expected: any }): Promise<string> {
    try {
        const el = await mount<PluginProjectUsage>(TAG, { scope: 'dashboard' });
        await el.prepare();
        const data = el.data;
        const result = {
            // 'noProject' is a valid end state when the runner has no project open
            settled: el.loadState === 'ready' || el.loadState === 'noProject',
            dataShapeOk: el.loadState !== 'ready' || (!!data
                && Array.isArray(data.modules)
                && Array.isArray(data.designSystems)
                && Array.isArray(data.languages)
                && typeof data.files.sources === 'number'
                && data.files.levels.every(l => typeof l.level === 'number')),
        };
        compare(result, testCase.expected);
        return JSON.stringify(result);
    } finally {
        cleanup();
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

/// <mls fileReference="_100555_/l2/pluginProject/pluginProjectUsage.ts" enhancement="_102027_/l2/enhancementLit" />

import { html, svg, nothing, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { PluginBaseModule } from '/_102027_/l2/pluginBaseModule.js';
import { getConfigProject } from '/_102027_/l2/libProjectConfig.js';
import { getTokens } from '/_102027_/l2/designSystemBase.js';
import {
    countByExtension,
    countByModule,
    countFilesByLevel,
    fileDates,
    latestDate,
    levelSeries,
    levelShares,
    pendingChanges,
    relativeTime,
    summarizeDesignSystems,
    summarizeLanguages,
    summarizeModules,
    testCoverage,
    weeklyActivity,
    type IDesignSystemSummary,
    type IFileCounts,
    type ILanguageSummary,
    type IModuleSummary,
    type IPendingChanges,
    type IStorFileLike,
    type IWeekBucket,
} from '/_100555_/l2/pluginProject/pluginProjectUsageCore.js';

export const pluginData: mls.plugin.IPluginData = {
    title: "Usage",
    getSvg(): TemplateResult {
        return svg`
     <svg height="22px" width="22px" version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 459.75 459.75" fill="currentColor" aria-hidden="true"><g> <path d="M447.652,304.13h-40.138c-6.681,0-12.097,5.416-12.097,12.097v95.805c0,6.681,5.416,12.098,12.097,12.098h40.138 c6.681,0,12.098-5.416,12.098-12.098v-95.805C459.75,309.546,454.334,304.13,447.652,304.13z"></path> <path d="M348.798,258.13H308.66c-6.681,0-12.098,5.416-12.098,12.097v141.805c0,6.681,5.416,12.098,12.098,12.098h40.138 c6.681,0,12.097-5.416,12.097-12.098V270.228C360.896,263.546,355.48,258.13,348.798,258.13z"></path> <path d="M151.09,304.13h-40.138c-6.681,0-12.097,5.416-12.097,12.097v95.805c0,6.681,5.416,12.098,12.097,12.098h40.138 c6.681,0,12.098-5.416,12.098-12.098v-95.805C163.188,309.546,157.771,304.13,151.09,304.13z"></path> <path d="M52.236,258.13H12.098C5.416,258.13,0,263.546,0,270.228v141.805c0,6.681,5.416,12.098,12.098,12.098h40.138 c6.681,0,12.097-5.416,12.097-12.098V270.228C64.333,263.546,58.917,258.13,52.236,258.13z"></path> <path d="M249.944,196.968h-40.138c-6.681,0-12.098,5.416-12.098,12.098v202.967c0,6.681,5.416,12.098,12.098,12.098h40.138 c6.681,0,12.098-5.416,12.098-12.098V209.066C262.042,202.384,256.625,196.968,249.944,196.968z"></path> <path d="M436.869,244.62c8.14,0,15-6.633,15-15v-48.479c0-8.284-6.716-15-15-15c-8.284,0-15,6.716-15,15v12.119L269.52,40.044 c-3.148-3.165-7.536-4.767-11.989-4.362c-4.446,0.403-8.482,2.765-11.011,6.445L131.745,209.185L30.942,144.969 c-6.987-4.451-16.26-2.396-20.71,4.592c-4.451,6.987-2.396,16.259,4.592,20.71l113.021,72c2.495,1.589,5.286,2.351,8.046,2.351 c4.783,0,9.475-2.285,12.376-6.507L261.003,74.025L400.8,214.62h-12.41c-8.284,0-15,6.716-15,15c0,8.284,6.716,15,15,15 c6.71,0,41.649,0,48.443,0H436.869z"></path> </g></svg>
    `;
    }
};

/// **collab_i18n_start**
const message_en = {
    title: 'Project usage',
    refresh: 'Refresh',
    updated: 'Updated',
    noDate: 'No date',
    loading: 'Loading project data…',
    noProject: 'Open a project to see its usage.',
    error: 'Could not read the project data.',
    retry: 'Try again',
    modules: 'Modules',
    withBackend: 'with backend',
    noModules: 'No modules yet',
    files: 'Source files',
    dataFiles: 'data files',
    dataShort: 'data',
    designSystems: 'Design systems',
    defaultDs: 'default',
    noDs: 'No design system',
    languages: 'Languages',
    noLanguages: 'No language set',
    routes: 'Backend routes',
    inModules: 'in {n} modules',
    noRoutes: 'No backend yet',
    pending: 'Not published',
    pendingNone: 'Everything published',
    changed: 'changed',
    created: 'new',
    renamed: 'renamed',
    deleted: 'deleted',
    showAll: 'Show all',
    byModule: 'Files by module and layer',
    byModuleSub: 'A bar without the backend color is a module without backend ({n} of {total}).',
    matrix: 'What each module has',
    matrixSub: 'An empty cell means that part is missing. The darker the cell, the larger the number.',
    module: 'Module',
    routesShort: 'Routes',
    activity: 'Activity in the last 12 weeks',
    activitySub: 'Files whose last change fell in each week',
    activityNone: 'No change dates for this project yet.',
    weekOf: 'Week of {d}',
    filesChanged: '{n} files changed',
    types: 'File types and tests',
    typesSub: 'What the project is made of',
    coverage: '.ts components with a test',
    coverageOf: '{a} of {b}',
    byLevel: 'Files by layer',
    byLevelSub: 'Each layer always keeps the same color.',
    filesWord: 'files',
    level: 'Layer',
    level0: 'Root',
    level1: 'Backend',
    level2: 'Frontend',
    level3: 'Studio',
    level4: 'States',
    level5: 'Config',
    level6: 'Dashboard',
    level7: 'Other',
}

const message_pt: MessageType = {
    title: 'Uso do projeto',
    refresh: 'Atualizar',
    updated: 'Atualizado',
    noDate: 'Sem data',
    loading: 'Carregando os dados do projeto…',
    noProject: 'Abra um projeto para ver o uso dele.',
    error: 'Não foi possível ler os dados do projeto.',
    retry: 'Tentar de novo',
    modules: 'Módulos',
    withBackend: 'com backend',
    noModules: 'Nenhum módulo ainda',
    files: 'Arquivos-fonte',
    dataFiles: 'arquivos de dados',
    dataShort: 'de dados',
    designSystems: 'Design systems',
    defaultDs: 'padrão',
    noDs: 'Nenhum design system',
    languages: 'Idiomas',
    noLanguages: 'Nenhum idioma definido',
    routes: 'Rotas de backend',
    inModules: 'em {n} módulos',
    noRoutes: 'Nenhum backend ainda',
    pending: 'Não publicados',
    pendingNone: 'Tudo publicado',
    changed: 'alterados',
    created: 'novos',
    renamed: 'renomeados',
    deleted: 'apagados',
    showAll: 'Ver todos',
    byModule: 'Arquivos por módulo e camada',
    byModuleSub: 'Barra sem a cor do backend = módulo sem backend ({n} de {total}).',
    matrix: 'O que cada módulo já tem',
    matrixSub: 'Casa vazia = falta essa parte. Quanto mais escura a casa, maior o número.',
    module: 'Módulo',
    routesShort: 'Rotas',
    activity: 'Atividade nas últimas 12 semanas',
    activitySub: 'Arquivos cuja última alteração caiu em cada semana',
    activityNone: 'Ainda não há datas de alteração neste projeto.',
    weekOf: 'Semana de {d}',
    filesChanged: '{n} arquivos alterados',
    types: 'Tipos de arquivo e testes',
    typesSub: 'Do que o projeto é feito',
    coverage: 'Componentes .ts com teste',
    coverageOf: '{a} de {b}',
    byLevel: 'Arquivos por camada',
    byLevelSub: 'Cada camada fica sempre com a mesma cor.',
    filesWord: 'arquivos',
    level: 'Camada',
    level0: 'Raiz',
    level1: 'Backend',
    level2: 'Frontend',
    level3: 'Studio',
    level4: 'Estados',
    level5: 'Config',
    level6: 'Dashboard',
    level7: 'Outros',
}

type MessageType = typeof message_en;

const messages: { [key: string]: MessageType } = {
    'en': message_en,
    'pt': message_pt
}
/// **collab_i18n_end**

type LoadState = 'idle' | 'loading' | 'ready' | 'noProject' | 'error';

export interface IUsageData {
    project: number;
    modules: IModuleSummary[];
    files: IFileCounts;
    byModule: Record<string, Record<number, number>>;
    extensions: { extension: string; count: number }[];
    coverage: { components: number; tested: number; percent: number };
    pending: IPendingChanges;
    activity: IWeekBucket[];
    hasActivity: boolean;
    designSystems: IDesignSystemSummary[];
    languages: ILanguageSummary[];
    lastUpdated?: string;
}

/** How many chips a list shows before "Show all". */
const CHIP_LIMIT = 6;
/** The layers a module is drawn with, in stack order. */
const MODULE_LEVELS = [1, 2, 4];
/** How many extensions the types chart lists. */
const EXTENSION_LIMIT = 8;

function fill(template: string, values: Record<string, string | number>): string {
    return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ''));
}

/** The repository's per-file dates (`update_at`), keyed by short path. */
function repositoryDates(details: mls.cbe.IPrj_settings | undefined): Map<string, string> {
    const out = new Map<string, string>();
    let info: unknown = details?.files;
    if (typeof info === 'string') {
        try { info = JSON.parse(info); } catch { info = undefined; }
    }
    const list = (info as mls.cbe.IPrjSourcesInfo | undefined)?.filesInfo;
    if (!Array.isArray(list)) return out;
    for (const item of list) if (item?.shortPath && item.update_at) out.set(item.shortPath, item.update_at);
    return out;
}

@customElement('plugin-project--plugin-project-usage-100555')
export class PluginProjectUsage extends PluginBaseModule {

    private msg: MessageType = messages['en'];
    private uiLang = 'en';

    @property({ type: Boolean }) autoPrepare: boolean = false;
    @state() loadState: LoadState = 'idle';
    @state() data: IUsageData | undefined;
    @state() private expanded: Record<string, boolean> = {};

    /** Reads everything the plugin shows; read-only, safe to call again (the Refresh button does). */
    async prepare(): Promise<void> {
        const project = mls.actualProject;
        if (!project) {
            this.data = undefined;
            this.loadState = 'noProject';
            return;
        }
        this.loadState = 'loading';
        try {
            const [config, themes] = await Promise.all([
                getConfigProject(project),
                getTokens(project).catch(() => []),
            ]);
            const files = mls.stor.files as unknown as Record<string, IStorFileLike>;
            const details = mls.l5.getProjectDetails(project);
            const repoDates = repositoryDates(details);
            const dateOf = (file: IStorFileLike) => {
                if (!repoDates.size) return undefined;
                try { return repoDates.get(mls.stor.getShortPath(file)); } catch { return undefined; }
            };
            const dates = fileDates(files, project, dateOf);
            const modules = summarizeModules(config);
            this.data = {
                project,
                modules,
                files: countFilesByLevel(files, project),
                byModule: countByModule(files, project, modules.map(m => m.name)),
                extensions: countByExtension(files, project),
                coverage: testCoverage(files, project),
                pending: pendingChanges(files, project),
                activity: weeklyActivity(dates, Date.now()),
                hasActivity: dates.length > 0,
                designSystems: summarizeDesignSystems(themes),
                languages: summarizeLanguages(config),
                lastUpdated: latestDate(dates, details?.repository_lastModified),
            };
            this.loadState = 'ready';
        } catch (err) {
            console.warn('[pluginProjectUsage] prepare failed:', err);
            this.loadState = 'error';
        }
    }

    firstUpdated() {
        if (this.scope === 'dashboard' || this.autoPrepare) this.prepare();
    }

    render(): TemplateResult {
        this.uiLang = this.getMessageKey(messages);
        this.msg = messages[this.uiLang];
        if (this.scope !== "dashboard") return html``;
        return html`
            <section class="usage" aria-busy=${this.loadState === 'loading'}>
                ${this.renderHeader()}
                ${this.renderBody()}
            </section>
        `;
    }

    private n(value: number): string {
        return value.toLocaleString(this.uiLang);
    }

    private levelName(level: number): string {
        const key = `level${level}` as keyof MessageType;
        return this.msg[key] ?? `${this.msg.level} ${level}`;
    }

    private renderHeader(): TemplateResult {
        const iso = this.data?.lastUpdated;
        const when = iso ? relativeTime(iso, Date.now(), this.uiLang) : '';
        const full = iso ? new Date(iso).toLocaleString(this.uiLang) : '';
        return html`
            <header class="usage-header">
                <span class="usage-icon">${pluginData.getSvg()}</span>
                <h2>${this.msg.title}</h2>
                ${this.loadState === 'ready' ? html`
                    <span class="usage-updated" title=${full}>
                        ${this.msg.updated}: ${when || this.msg.noDate}
                    </span>` : nothing}
                <button class="usage-refresh" type="button" title=${this.msg.refresh} aria-label=${this.msg.refresh}
                    ?disabled=${this.loadState === 'loading'} @click=${() => this.prepare()}>↻</button>
            </header>
        `;
    }

    private renderBody(): TemplateResult {
        switch (this.loadState) {
            case 'noProject':
                return html`<p class="usage-message">${this.msg.noProject}</p>`;
            case 'error':
                return html`
                    <div class="usage-message usage-error" role="alert">
                        <span>${this.msg.error}</span>
                        <button type="button" @click=${() => this.prepare()}>${this.msg.retry}</button>
                    </div>`;
            case 'ready':
                return this.data ? this.renderData(this.data) : html``;
            default:
                return this.renderSkeleton();
        }
    }

    private renderSkeleton(): TemplateResult {
        return html`
            <p class="usage-sr-only">${this.msg.loading}</p>
            <div class="usage-cards">
                ${[0, 1, 2, 3].map(() => html`<div class="usage-card usage-skeleton"></div>`)}
            </div>`;
    }

    private renderData(data: IUsageData): TemplateResult {
        return html`
            ${this.renderCards(data)}
            <div class="usage-panels">
                ${this.renderByModule(data)}
                ${this.renderMatrix(data)}
                ${this.renderActivity(data)}
                ${this.renderTypes(data)}
                ${this.renderLevels(data.files)}
            </div>
        `;
    }

    // ---- cards ----

    private renderCards(data: IUsageData): TemplateResult {
        const withBackend = data.modules.filter(m => m.hasBackend);
        const routes = data.modules.reduce((sum, m) => sum + m.routes, 0);
        const defaultDs = data.designSystems.find(d => d.isDefault);
        const p = data.pending;
        const pendingParts = ([['changed', p.changed], ['created', p.created], ['renamed', p.renamed], ['deleted', p.deleted]] as const)
            .filter(([, n]) => n > 0).map(([key, n]) => `${this.n(n)} ${this.msg[key]}`);
        return html`
            <div class="usage-cards">
                ${this.renderCard(this.msg.modules, data.modules.length,
                    data.modules.length ? `${withBackend.length} ${this.msg.withBackend}` : this.msg.noModules,
                    'modules', data.modules.map(m => ({ label: m.name, accent: m.hasBackend, hint: m.hasBackend ? this.msg.withBackend : '' })))}
                ${this.renderCard(this.msg.files, data.files.sources, `+ ${this.n(data.files.data)} ${this.msg.dataFiles}`)}
                ${this.renderCard(this.msg.designSystems, data.designSystems.length,
                    defaultDs ? `${this.msg.defaultDs}: ${defaultDs.name}` : this.msg.noDs,
                    'ds', data.designSystems.map(d => ({ label: d.name, accent: d.isDefault, hint: d.isDefault ? this.msg.defaultDs : '' })))}
                ${this.renderCard(this.msg.languages, data.languages.length,
                    data.languages.length ? data.languages.map(l => l.code).join(' · ') : this.msg.noLanguages,
                    'languages', data.languages.map(l => ({ label: l.name, accent: false, hint: l.code })))}
                ${this.renderCard(this.msg.routes, routes,
                    routes ? fill(this.msg.inModules, { n: withBackend.length }) : this.msg.noRoutes)}
                <article class="usage-card">
                    <span class="usage-card-label">${this.msg.pending}</span>
                    <strong class="usage-card-value">${this.n(p.total)}</strong>
                    <span class="usage-card-detail usage-status">
                        <i class=${p.total ? 'is-warning' : 'is-ok'} aria-hidden="true"></i>
                        ${p.total ? pendingParts.join(' · ') : this.msg.pendingNone}
                    </span>
                </article>
            </div>
        `;
    }

    private renderCard(label: string, value: number, detail: string, listKey?: string,
        items: { label: string; accent: boolean; hint: string }[] = []): TemplateResult {
        const open = listKey ? !!this.expanded[listKey] : false;
        const visible = open ? items : items.slice(0, CHIP_LIMIT);
        return html`
            <article class="usage-card">
                <span class="usage-card-label">${label}</span>
                <strong class="usage-card-value">${this.n(value)}</strong>
                <span class="usage-card-detail">${detail}</span>
                ${visible.length ? html`
                    <ul class="usage-chips">
                        ${visible.map(item => html`
                            <li class=${item.accent ? 'is-accent' : ''} title=${item.hint}>${item.label}</li>`)}
                        ${!open && items.length > CHIP_LIMIT ? html`
                            <li><button type="button" class="usage-more"
                                @click=${() => { this.expanded = { ...this.expanded, [listKey!]: true }; }}>
                                ${this.msg.showAll} (${items.length})</button></li>` : nothing}
                    </ul>` : nothing}
            </article>
        `;
    }

    private renderPanel(title: string, sub: string, body: TemplateResult, wide = false): TemplateResult {
        return html`
            <section class="usage-panel ${wide ? 'is-wide' : ''}">
                <h3>${title}</h3>
                <p class="usage-panel-sub">${sub}</p>
                ${body}
            </section>
        `;
    }

    private renderLegend(levels: number[]): TemplateResult {
        return html`
            <ul class="usage-inline-legend">
                ${levels.map(level => html`
                    <li><span class="usage-swatch ${levelSeries(level)}"></span>L${level} · ${this.levelName(level)}</li>`)}
            </ul>`;
    }

    // ---- 1. module x layer ----

    private renderByModule(data: IUsageData): TemplateResult {
        if (!data.modules.length) return html``;
        const rows = data.modules.map(m => {
            const counts = data.byModule[m.name] ?? {};
            const total = MODULE_LEVELS.reduce((sum, level) => sum + (counts[level] ?? 0), 0);
            return { name: m.name, counts, total };
        }).sort((a, b) => b.total - a.total);
        const max = Math.max(1, ...rows.map(r => r.total));
        const without = data.modules.filter(m => !(data.byModule[m.name]?.[1])).length;
        const body = html`
            ${this.renderLegend(MODULE_LEVELS)}
            <div class="usage-rows">
                ${rows.map(r => html`
                    <div class="usage-row"
                        title=${`${r.name}\n${MODULE_LEVELS.map(level => `L${level} · ${this.levelName(level)}: ${this.n(r.counts[level] ?? 0)}`).join('\n')}`}>
                        <span class="usage-row-name">${r.name}</span>
                        <span class="usage-stack">
                            ${MODULE_LEVELS.filter(level => (r.counts[level] ?? 0) > 0).map(level => html`
                                <span class=${levelSeries(level)} style=${`flex: 0 0 ${((r.counts[level] ?? 0) / max) * 100}%`}></span>`)}
                        </span>
                        <span class="usage-row-total">${this.n(r.total)}</span>
                    </div>`)}
            </div>`;
        return this.renderPanel(this.msg.byModule, fill(this.msg.byModuleSub, { n: without, total: data.modules.length }), body);
    }

    // ---- 2. maturity matrix ----

    private renderMatrix(data: IUsageData): TemplateResult {
        if (!data.modules.length) return html``;
        const columns: { label: string; value: (m: IModuleSummary) => number }[] = [
            { label: this.levelName(2), value: m => data.byModule[m.name]?.[2] ?? 0 },
            { label: this.levelName(4), value: m => data.byModule[m.name]?.[4] ?? 0 },
            { label: this.levelName(1), value: m => data.byModule[m.name]?.[1] ?? 0 },
            { label: this.msg.routesShort, value: m => m.routes },
        ];
        const maxes = columns.map(c => Math.max(1, ...data.modules.map(c.value)));
        const body = html`
            <div class="usage-matrix-scroll">
                <table class="usage-matrix">
                    <thead><tr><th scope="col">${this.msg.module}</th>${columns.map(c => html`<th scope="col">${c.label}</th>`)}</tr></thead>
                    <tbody>
                        ${data.modules.map(m => html`
                            <tr>
                                <th scope="row">${m.name}</th>
                                ${columns.map((c, i) => {
                                    const v = c.value(m);
                                    if (!v) return html`<td class="is-empty" aria-label=${`${c.label}: 0`}>—</td>`;
                                    const strength = Math.round(15 + 60 * (v / maxes[i]));
                                    return html`<td class="is-filled" style=${`--usage-cell: ${strength}%`}>${this.n(v)}</td>`;
                                })}
                            </tr>`)}
                    </tbody>
                </table>
            </div>`;
        return this.renderPanel(this.msg.matrix, this.msg.matrixSub, body);
    }

    // ---- 3. activity ----

    private renderActivity(data: IUsageData): TemplateResult {
        if (!data.hasActivity) {
            return this.renderPanel(this.msg.activity, this.msg.activitySub,
                html`<p class="usage-message">${this.msg.activityNone}</p>`);
        }
        const weeks = data.activity;
        const max = Math.max(1, ...weeks.map(w => w.count));
        const peak = weeks.findIndex(w => w.count === max);
        const label = (iso: string) => new Date(iso).toLocaleDateString(this.uiLang, { day: '2-digit', month: '2-digit' });
        const body = html`
            <div class="usage-cols" role="img"
                aria-label=${weeks.map(w => `${fill(this.msg.weekOf, { d: label(w.start) })}: ${w.count}`).join(', ')}>
                ${weeks.map((w, i) => {
                    const h = (w.count / max) * 100;
                    const showValue = w.count > 0 && (i === peak || i === weeks.length - 1);
                    return html`
                        <span class="usage-col ${i === weeks.length - 1 ? 'is-current' : ''}"
                            title=${`${fill(this.msg.weekOf, { d: label(w.start) })}\n${fill(this.msg.filesChanged, { n: w.count })}`}>
                            ${showValue ? html`<b style=${`bottom: calc(${h}% + 4px)`}>${this.n(w.count)}</b>` : nothing}
                            <span class="series-1" style=${`height: ${h}%`}></span>
                        </span>`;
                })}
            </div>
            <div class="usage-xaxis">
                ${weeks.map((w, i) => html`<span>${i % 2 ? '' : label(w.start)}</span>`)}
            </div>`;
        return this.renderPanel(this.msg.activity, this.msg.activitySub, body);
    }

    // ---- 4. file types + test coverage ----

    private renderTypes(data: IUsageData): TemplateResult {
        const list = data.extensions.slice(0, EXTENSION_LIMIT);
        const max = Math.max(1, ...list.map(e => e.count));
        const c = data.coverage;
        const body = html`
            <div class="usage-hbars">
                ${list.map(e => html`
                    <div class="usage-hbar" title=${`${e.extension}: ${this.n(e.count)}`}>
                        <code>${e.extension}</code>
                        <span class="usage-hbar-track"><span class="series-1" style=${`width: ${(e.count / max) * 100}%`}></span></span>
                        <span class="usage-hbar-value">${this.n(e.count)}</span>
                    </div>`)}
            </div>
            ${c.components ? html`
                <div class="usage-meter">
                    <div class="usage-meter-top">
                        <span>${this.msg.coverage}</span>
                        <span class="usage-meter-value">${fill(this.msg.coverageOf, { a: this.n(c.tested), b: this.n(c.components) })} · ${c.percent}%</span>
                    </div>
                    <span class="usage-meter-track" role="img" aria-label=${`${this.msg.coverage}: ${c.percent}%`}>
                        <span class="series-1" style=${`width: ${c.percent}%`}></span>
                    </span>
                </div>` : nothing}`;
        return this.renderPanel(this.msg.types, this.msg.typesSub, body);
    }

    // ---- 5. layers: donut + list ----

    private renderLevels(files: IFileCounts): TemplateResult {
        if (!files.total) return html``;
        const shares = levelShares(files.levels);
        const R = 62;
        const C = 2 * Math.PI * R;
        const GAP = 2;
        let offset = 0;
        const arcs = shares.filter(s => s.count > 0).map(s => {
            const len = (s.count / files.total) * C;
            const arc = svg`<circle class=${`usage-arc ${levelSeries(s.level)}`} cx="80" cy="80" r=${R}
                stroke-dasharray=${`${Math.max(len - GAP, 1.5)} ${C}`} stroke-dashoffset=${-offset}
                transform="rotate(-90 80 80)"><title>${`L${s.level} · ${this.levelName(s.level)}: ${this.n(s.count)} (${s.percent}%)`}</title></circle>`;
            offset += len;
            return arc;
        });
        const body = html`
            <div class="usage-donut">
                <svg width="160" height="160" viewBox="0 0 160 160" role="img"
                    aria-label=${shares.map(s => `L${s.level} ${this.levelName(s.level)}: ${s.count}`).join(', ')}>
                    ${arcs}
                    <text class="usage-donut-total" x="80" y="80" text-anchor="middle">${this.n(files.total)}</text>
                    <text class="usage-donut-sub" x="80" y="98" text-anchor="middle">${this.msg.filesWord}</text>
                </svg>
                <ul class="usage-legend">
                    ${files.levels.map(l => html`
                        <li>
                            <span class="usage-dot ${levelSeries(l.level)}"></span>
                            <span class="usage-legend-name">L${l.level} · ${this.levelName(l.level)}</span>
                            <span class="usage-legend-count">${this.n(l.sources)}</span>
                            <span class="usage-legend-data">${l.data ? `+ ${this.n(l.data)} ${this.msg.dataShort}` : ''}</span>
                        </li>`)}
                </ul>
            </div>`;
        return this.renderPanel(this.msg.byLevel, this.msg.byLevelSub, body, true);
    }
}

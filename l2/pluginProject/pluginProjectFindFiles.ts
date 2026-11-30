/// <mls fileReference="_100555_/l2/pluginProject/pluginProjectFindFiles.ts" enhancement="_102027_/l2/enhancementLit" />

import { html, svg, nothing, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { PluginBaseModule } from '/_102027_/l2/pluginBaseModule.js';
import { MindMapData } from '/_102027_/l2/libMindMap.js';
import '/_100554_/l2/widgetMindMapL4.js';
import { offerTour } from '/_102027_/l2/tour/tour.js';
import '/_102027_/l2/tour/tourHelp.js';
import { FIND_FILES_TOUR } from '/_100555_/l2/tour/tours.js';
import {
    FILE_TYPES,
    buildMatcher,
    candidateFiles,
    displayPath,
    runLimited,
    searchContent,
    splitByRanges,
    type ILineMatch,
} from '/_100555_/l2/pluginProject/pluginProjectFindFilesCore.js';

/// **collab_i18n_start**
const message_pt = {
    placeholder: 'Pesquisar nos arquivos…',
    search: 'Pesquisar',
    cancel: 'Cancelar',
    project: 'Projeto',
    allProjects: 'Todos os projetos',
    types: 'Tipos',
    caseSensitive: 'Diferenciar maiúsculas e minúsculas',
    regex: 'Usar expressão regular',
    listView: 'Lista',
    mapView: 'Mapa',
    hint: 'Digite um texto e tecle Enter. Use .* para expressão regular e Aa para diferenciar maiúsculas.',
    searching: 'Pesquisando {done} de {total} arquivos…',
    cancelled: 'Pesquisa cancelada: {matches} ocorrências em {files} arquivos até aqui.',
    summary: '{matches} ocorrências em {files} arquivos ({scanned} arquivos lidos).',
    noResults: 'Nenhum resultado em {scanned} arquivos.',
    noTypes: 'Marque ao menos um tipo de arquivo.',
    invalidRegex: 'Expressão regular inválida: {error}',
    more: '+{count} ocorrências não listadas neste arquivo',
    line: 'Linha {line}',
    toggleFile: 'Mostrar ou esconder as linhas deste arquivo',
    openAt: 'Abrir {path} na linha {line}',
};

const message_en = {
    placeholder: 'Search in files…',
    search: 'Search',
    cancel: 'Cancel',
    project: 'Project',
    allProjects: 'All projects',
    types: 'Types',
    caseSensitive: 'Match case',
    regex: 'Use regular expression',
    listView: 'List',
    mapView: 'Map',
    hint: 'Type some text and press Enter. Use .* for a regular expression and Aa to match case.',
    searching: 'Searching {done} of {total} files…',
    cancelled: 'Search cancelled: {matches} matches in {files} files so far.',
    summary: '{matches} matches in {files} files ({scanned} files read).',
    noResults: 'No results in {scanned} files.',
    noTypes: 'Select at least one file type.',
    invalidRegex: 'Invalid regular expression: {error}',
    more: '+{count} more matches in this file',
    line: 'Line {line}',
    toggleFile: 'Show or hide this file\'s lines',
    openAt: 'Open {path} at line {line}',
};

type MessageType = typeof message_en;

const messages: { [key: string]: MessageType } = {
    'pt': message_pt,
    'en': message_en
}
/// **collab_i18n_end**

const STORAGE_KEY = 'collab.pluginFindFiles.v1';
const CONCURRENCY = 8;
const MAX_PER_FILE = 50;
const ALL = 'all';

interface IFileResult {
    key: string;
    path: string;
    matches: ILineMatch[];
    total: number;
}

interface ISaved {
    text?: string;
    regex?: boolean;
    caseSensitive?: boolean;
    types?: string[];
    project?: string;
}

function fill(template: string, values: Record<string, string | number>): string {
    return template.replace(/\{(\w+)\}/g, (_, k) => (k in values ? String(values[k]) : `{${k}}`));
}

@customElement('plugin-project--plugin-project-find-files-100555')
export class PluginProjectFindFiles extends PluginBaseModule {

    private msg: MessageType = messages['en'];
    private uiLang = 'en';
    /** bumped on every search and on cancel; a running search stops when it no longer matches */
    private searchId = 0;

    @property() mode: 'list' | 'map' = 'list';
    @property({ attribute: false }) dataJson: MindMapData | undefined;

    @state() text = '';
    @state() regex = false;
    @state() caseSensitive = false;
    @state() types: string[] = ['.ts'];
    @state() project = '';
    @state() phase: 'idle' | 'searching' | 'done' | 'cancelled' = 'idle';
    @state() done = 0;
    @state() total = 0;
    @state() results: IFileResult[] = [];
    @state() error = '';
    @state() collapsed = new Set<string>();

    connectedCallback() {
        super.connectedCallback();
        this.restore();
    }

    disconnectedCallback() {
        this.searchId++;
        super.disconnectedCallback();
    }

    // The first time the search is on screen, its tour is offered (once per version: the engine remembers).
    private tourOffered = false;

    updated(changed: Map<string | number | symbol, unknown>) {
        super.updated(changed);
        if (changed.has('mode') && this.mode === 'map') this.configMode();
        if (!this.tourOffered && this.scope === 'dashboard') {
            this.tourOffered = true;
            setTimeout(() => offerTour(FIND_FILES_TOUR, { busy: this.phase === 'searching' }), 800);
        }
    }

    // ---- persistence: per-viewer convenience only, never required ----

    private restore() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as ISaved;
            if (typeof saved.text === 'string') this.text = saved.text;
            if (typeof saved.regex === 'boolean') this.regex = saved.regex;
            if (typeof saved.caseSensitive === 'boolean') this.caseSensitive = saved.caseSensitive;
            if (Array.isArray(saved.types)) {
                const types = saved.types.filter(t => (FILE_TYPES as readonly string[]).includes(t));
                if (types.length) this.types = types;
            }
            if (typeof saved.project === 'string') this.project = saved.project;
        } catch { /* storage unavailable: keep defaults */ }
    }

    private persist() {
        try {
            const saved: ISaved = { text: this.text, regex: this.regex, caseSensitive: this.caseSensitive, types: this.types, project: this.project };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
        } catch { /* storage unavailable */ }
    }

    // ---- projects ----

    private projectIds(): number[] {
        const actual = mls.actualProject as number;
        if (!actual) return [];
        const deps = mls.l5.getProjectDependencies(actual, false) || [];
        return [actual, ...deps.filter(p => p !== actual)];
    }

    private projectLabel(p: number): string {
        let name = '';
        try { name = mls.l5.getProjectDetails(p)?.name || ''; } catch { /* no details */ }
        return name && name !== String(p) ? `${name} (${p})` : String(p);
    }

    /** the selected project, falling back to the open one when the saved choice is gone */
    private selectedProject(ids: number[]): string {
        if (this.project === ALL) return ALL;
        return ids.map(String).includes(this.project) ? this.project : String(ids[0] ?? '');
    }

    // ---- render ----

    render(): TemplateResult {
        this.uiLang = this.getMessageKey(messages);
        this.msg = messages[this.uiLang];
        if (this.scope !== 'dashboard') return html``;
        return html`
            <div class="plugin-container ff">
                <header class="ff-header">
                    <span class="ff-icon" aria-hidden="true">${pluginData.getSvg()}</span>
                    <h2>${pluginData.title}</h2>
                    ${this.renderViewToggle()}
                    <collab-tour-help-102027 .tour=${FIND_FILES_TOUR}></collab-tour-help-102027>
                </header>
                ${this.renderForm()}
                ${this.renderStatus()}
                ${this.mode === 'list' ? this.renderList() : this.renderMap()}
            </div>
        `;
    }

    private renderViewToggle(): TemplateResult {
        const btn = (view: 'list' | 'map', label: string, icon: TemplateResult) => html`
            <button type="button" class="ff-icon-btn" data-view=${view} aria-pressed=${this.mode === view}
                title=${label} aria-label=${label} @click=${this.changeMode}>${icon}</button>`;
        return html`
            <div class="ff-toggle" role="group" data-tour="findfiles-view">
                ${btn('list', this.msg.listView, svg`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`)}
                ${btn('map', this.msg.mapView, svg`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6" r="2" fill="currentColor"/><circle cx="6" cy="18" r="2" fill="currentColor"/><circle cx="18" cy="18" r="2" fill="currentColor"/><path d="M12 8v4M10 14l-4 2M14 14l4 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`)}
            </div>`;
    }

    private renderForm(): TemplateResult {
        const ids = this.projectIds();
        const selected = this.selectedProject(ids);
        const searching = this.phase === 'searching';
        return html`
            <form class="ff-form" @submit=${this.onSubmit} @keydown=${this.onKeyDown}>
                <div class="ff-query ${this.error ? 'is-invalid' : ''}" data-tour="findfiles-query">
                    <input name="searchText" type="search" autocomplete="off" spellcheck="false"
                        placeholder=${this.msg.placeholder} aria-label=${this.msg.placeholder}
                        aria-invalid=${this.error ? 'true' : 'false'}
                        .value=${this.text} @input=${this.onInput} />
                    <button type="button" class="ff-opt" aria-pressed=${this.caseSensitive}
                        title=${this.msg.caseSensitive} aria-label=${this.msg.caseSensitive}
                        @click=${() => this.toggleOption('caseSensitive')}>Aa</button>
                    <button type="button" class="ff-opt" aria-pressed=${this.regex}
                        title=${this.msg.regex} aria-label=${this.msg.regex}
                        @click=${() => this.toggleOption('regex')}>.*</button>
                </div>

                <label class="ff-field" data-tour="findfiles-project">
                    <span>${this.msg.project}</span>
                    <select name="filterProject" @change=${this.onProject}>
                        ${ids.map(p => html`<option value=${String(p)} ?selected=${selected === String(p)}>${this.projectLabel(p)}</option>`)}
                        ${ids.length > 1 ? html`<option value=${ALL} ?selected=${selected === ALL}>${this.msg.allProjects}</option>` : nothing}
                    </select>
                </label>

                ${searching
                    ? html`<button type="button" class="ff-btn is-secondary" data-tour="findfiles-search" @click=${this.cancel}>${this.msg.cancel}</button>`
                    : html`<button type="submit" class="ff-btn" data-tour="findfiles-search">${this.msg.search}</button>`}

                <fieldset class="ff-types" data-tour="findfiles-types">
                    <legend>${this.msg.types}</legend>
                    ${FILE_TYPES.map(t => html`
                        <button type="button" class="ff-chip" aria-pressed=${this.types.includes(t)}
                            @click=${() => this.toggleType(t)}>${t}</button>`)}
                </fieldset>
            </form>
        `;
    }

    private renderStatus(): TemplateResult {
        const files = this.results.length;
        const matches = this.results.reduce((s, r) => s + r.total, 0);
        if (this.error) return html`<p data-tour="findfiles-status" class="ff-status is-error" role="alert">${this.error}</p>`;
        if (this.phase === 'idle') return html`<p data-tour="findfiles-status" class="ff-status">${this.msg.hint}</p>`;
        if (this.phase === 'searching') {
            const pct = this.total ? Math.round((this.done / this.total) * 100) : 0;
            return html`
                <div data-tour="findfiles-status" class="ff-status" role="status">
                    <span>${fill(this.msg.searching, { done: this.fmt(this.done), total: this.fmt(this.total) })}</span>
                    <span class="ff-progress"><span style="width:${pct}%"></span></span>
                </div>`;
        }
        if (this.phase === 'cancelled') {
            return html`<p data-tour="findfiles-status" class="ff-status" role="status">${fill(this.msg.cancelled, { matches: this.fmt(matches), files: this.fmt(files) })}</p>`;
        }
        if (!files) return html`<p data-tour="findfiles-status" class="ff-status" role="status">${fill(this.msg.noResults, { scanned: this.fmt(this.total) })}</p>`;
        return html`<p data-tour="findfiles-status" class="ff-status" role="status">${fill(this.msg.summary, { matches: this.fmt(matches), files: this.fmt(files), scanned: this.fmt(this.total) })}</p>`;
    }

    private renderList(): TemplateResult {
        return html`
            <ul class="results-list ff-results" data-tour=${this.results.length ? 'findfiles-results' : nothing}>
                ${this.results.map(r => {
                    const open = !this.collapsed.has(r.key);
                    return html`
                        <li class="ff-file">
                            <button type="button" class="ff-file-head" aria-expanded=${open} title=${this.msg.toggleFile}
                                @click=${() => this.toggleFile(r.key)}>
                                <span class="ff-caret" aria-hidden="true">${open ? '▾' : '▸'}</span>
                                <span class="ff-path">${r.path}</span>
                                <span class="ff-count">${this.fmt(r.total)}</span>
                            </button>
                            ${open ? html`
                                <ol class="ff-lines">
                                    ${r.matches.map(m => html`
                                        <li>
                                            <button type="button" class="ff-line"
                                                title=${fill(this.msg.openAt, { path: r.path, line: m.line })}
                                                @click=${() => this.openFile(r.key, m.line, m.column)}>
                                                <span class="ff-lineno" aria-label=${fill(this.msg.line, { line: m.line })}>${m.line}</span>
                                                <code>${splitByRanges(m.text, m.ranges).map(p => p.hit ? html`<mark>${p.text}</mark>` : p.text)}</code>
                                            </button>
                                        </li>`)}
                                </ol>
                                ${r.total > r.matches.length
                                    ? html`<p class="ff-more">${fill(this.msg.more, { count: this.fmt(r.total - r.matches.length) })}</p>`
                                    : nothing}
                            ` : nothing}
                        </li>`;
                })}
            </ul>
        `;
    }

    private renderMap(): TemplateResult {
        if (!this.dataJson || !this.results.length) return html``;
        return html`<widget-mind-map-l4-100554 .mapState=${this.dataJson} showbreadcrumb="off"></widget-mind-map-l4-100554>`;
    }

    private fmt(n: number): string {
        return n.toLocaleString(this.uiLang);
    }

    // ---- form events ----

    private onInput(e: Event) {
        this.text = (e.target as HTMLInputElement).value;
        if (this.error) this.error = '';
    }

    private onKeyDown(e: KeyboardEvent) {
        if (e.key === 'Escape' && this.phase === 'searching') {
            e.preventDefault();
            this.cancel();
        }
    }

    private onSubmit(e: Event) {
        e.preventDefault();
        this.onSearch();
    }

    private onProject(e: Event) {
        this.project = (e.target as HTMLSelectElement).value;
        this.persist();
    }

    private toggleOption(name: 'regex' | 'caseSensitive') {
        this[name] = !this[name];
        this.error = '';
        this.persist();
    }

    private toggleType(type: string) {
        this.types = this.types.includes(type) ? this.types.filter(t => t !== type) : [...this.types, type];
        this.persist();
    }

    private toggleFile(key: string) {
        const next = new Set(this.collapsed);
        if (next.has(key)) next.delete(key); else next.add(key);
        this.collapsed = next;
    }

    changeMode(e: MouseEvent) {
        const btn = (e.currentTarget as HTMLElement | null)?.closest<HTMLElement>('[data-view]');
        const view = btn?.dataset.view;
        if (view === 'list' || view === 'map') this.mode = view;
    }

    // ---- search ----

    cancel() {
        if (this.phase !== 'searching') return;
        this.searchId++;
        this.phase = 'cancelled';
    }

    async onSearch() {
        if (this.phase === 'searching') return;
        const matcher = buildMatcher(this.text, { regex: this.regex, caseSensitive: this.caseSensitive });
        if (!matcher.ok) {
            this.error = matcher.reason === 'invalid' ? fill(this.msg.invalidRegex, { error: matcher.error || '' }) : '';
            if (matcher.reason === 'empty') (this.querySelector('[name="searchText"]') as HTMLInputElement | null)?.focus();
            return;
        }
        if (!this.types.length) {
            this.error = this.msg.noTypes;
            return;
        }
        this.error = '';
        this.persist();

        const ids = this.projectIds();
        const selected = this.selectedProject(ids);
        const projects = selected === ALL ? ids : [Number(selected)];
        const files = mls.stor.files as Record<string, mls.stor.IFileInfo>;
        const keys = candidateFiles(files, { projects, extensions: this.types });

        const id = ++this.searchId;
        const found: IFileResult[] = [];
        this.results = [];
        this.collapsed = new Set();
        this.dataJson = undefined;
        this.done = 0;
        this.total = keys.length;
        this.phase = 'searching';

        let lastPaint = 0;
        await runLimited(keys, CONCURRENCY, async (key, index) => {
            const file = files[key];
            let content: string | Blob | null = null;
            try {
                content = file ? await file.getContent('') : null;
            } catch (err) {
                console.warn('[find-files] could not read', key, err);
            }
            if (id !== this.searchId) return;
            if (typeof content === 'string') {
                const r = searchContent(content, matcher, MAX_PER_FILE);
                if (r.total) found[index] = { key, path: displayPath(file), matches: r.matches, total: r.total };
            }
            this.done++;
            // repaint at most every 100ms; results keep the file order, whatever the read order
            const now = Date.now();
            if (now - lastPaint > 100) {
                lastPaint = now;
                this.results = found.filter(Boolean);
            }
        }, () => id !== this.searchId);

        if (id !== this.searchId) {
            // cancelled: keep what was found until then, unless a newer search took over
            const phase = this.phase as PluginProjectFindFiles['phase'];
            if (phase === 'cancelled') this.results = found.filter(Boolean);
            return;
        }
        this.results = found.filter(Boolean);
        this.phase = 'done';
        if (this.mode === 'map') this.configMode();
    }

    configMode() {
        const center = 'findFiles';
        const main = {
            id: center,
            label: 'Find Files',
            type: 'findFile',
            meta: { fileKey: 'findFiles' },
            related: [] as string[],
        };
        const nodes: any[] = [main];
        for (const r of this.results) {
            const file = mls.stor.files[r.key];
            if (!file) continue;
            const id = center + '_' + r.key;
            main.related.push(id);
            nodes.push({
                id,
                label: mls.stor.convertFileToFileReference(file),
                type: 'findFile_item',
                related: [],
                meta: { fileKey: 'findFiles' },
                navigate: true,
            });
        }
        this.dataJson = { current: center, nodes } as any;
    }

    // ---- open ----

    async openFile(key: string, line?: number, column?: number) {
        const file = mls.stor.files[key];
        if (!file) return;
        await this.fireEvents('open', file);
        if (line) this.revealLine(file, line, column || 1);
    }

    /**
     * The open event carries no line, so once the editor shows the file's model, move the
     * cursor there. Best effort: gives up quietly after ~3s if no editor shows the model.
     */
    private async revealLine(file: mls.stor.IFileInfo, line: number, column: number) {
        try {
            const base = await file.getOrCreateModel();
            const model = base?.model;
            if (!model) return;
            for (let attempt = 0; attempt < 30; attempt++) {
                const editors = mls.editor.findEditorsByModel(model) || [];
                if (editors.length) {
                    const end = model.getLineMaxColumn(Math.min(line, model.getLineCount()));
                    for (const ed of editors) {
                        ed.setSelection({ startLineNumber: line, startColumn: column, endLineNumber: line, endColumn: end });
                        ed.revealLineInCenter(line);
                    }
                    return;
                }
                await new Promise(r => setTimeout(r, 100));
            }
        } catch (err) {
            console.warn('[find-files] could not reveal line', err);
        }
    }

    async fireEvents(action: string, file: mls.stor.IFileInfo, timeout: number = 0) {
        try {
            const params = {} as mls.events.IFileAction;

            await file.getOrCreateModel();

            (params.action as any) = action;
            params.level = file.level;
            params.project = file.project;
            params.shortName = file.shortName;
            params.extension = file.extension;
            params.folder = file.folder;
            params.position = 'left';

            if (['open'].includes(action)) {
                let name = `_${file.project}_${file.shortName}`;
                if (file.folder) name = `_${file.project}_${file.folder}/${file.shortName}`;
                mls.actual[2].setFullName(name);
                mls.actual[2]['left'] = file;
            }

            mls.events.fire([mls.actualLevel], ['FileAction'], JSON.stringify(params), timeout);
        } catch (err: any) {
            console.error('[find-files] could not open file', err);
        }
    }

}

export const pluginData: mls.plugin.IPluginData = {
    title: "Find in Files",
    getSvg(): TemplateResult {
        return svg`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110.94 122.88"><title>lookup</title><path fill="currentColor" d="M19.26,40.53a2.74,2.74,0,0,1-2.59-2.82,2.69,2.69,0,0,1,2.59-2.82H63.41A2.72,2.72,0,0,1,66,37.71a2.68,2.68,0,0,1-2.58,2.82ZM79.41,66a24.82,24.82,0,0,1,20.78,38.41l10.75,11.71-7.42,6.77-10.36-11.4A24.82,24.82,0,1,1,79.41,66Zm13.2,11.62a18.66,18.66,0,1,0,5.47,13.2,18.66,18.66,0,0,0-5.47-13.2Zm-73.32-22a2.73,2.73,0,0,1-2.58-2.82A2.68,2.68,0,0,1,19.29,50H41.37A2.74,2.74,0,0,1,44,52.84a2.68,2.68,0,0,1-2.58,2.82ZM82.76,17.14H92a6.64,6.64,0,0,1,6.61,6.61V55.18c-.2,2.07-5.27,2.1-5.7,0V23.75a.92.92,0,0,0-.94-.94H82.73V55.18c-.49,1.88-4.72,2.16-5.67,0V6.61a.92.92,0,0,0-.94-.94H6.58a1,1,0,0,0-.68.27,1,1,0,0,0-.26.67V85.18a1,1,0,0,0,.26.67,1,1,0,0,0,.68.27H43.36c2.86.29,3,5.23,0,5.67H21.5v10.53a.92.92,0,0,0,.94.94H43.36c2.07.23,2.74,4.94,0,5.67H22.48a6.62,6.62,0,0,1-6.61-6.61V91.79H6.61a6.49,6.49,0,0,1-4.66-2A6.56,6.56,0,0,1,0,85.18V6.61A6.49,6.49,0,0,1,2,2,6.55,6.55,0,0,1,6.61,0H76.16a6.51,6.51,0,0,1,4.66,2,6.54,6.54,0,0,1,1.94,4.66V17.14ZM19.26,25.4a2.74,2.74,0,0,1-2.59-2.82,2.69,2.69,0,0,1,2.59-2.82H63.41A2.73,2.73,0,0,1,66,22.58a2.69,2.69,0,0,1-2.58,2.82Z"/></svg>
    `;
    }
};

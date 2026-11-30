/// <mls fileReference="_100555_/l2/pluginProject/pluginProjectUsageCore.ts" enhancement="_blank" />

// Pure numbers behind the "Usage" plugin: what a project is made of. Nothing here touches the
// platform — the component feeds it `mls.stor.files`, the project's config and its design systems.

/** The subset of `mls.stor.IFileInfo` this module reads. */
export interface IStorFileLike {
    project: number;
    level: number;
    shortName: string;
    folder: string;
    extension: string;
    status?: string;
    updatedAt?: string;
}

/** Companions of a component: they belong to the `.ts` of the same name and never count on their own. */
const SOURCE_EXTENSIONS = new Set(['.ts', '.defs.ts', '.test.ts', '.less', '.html']);

export interface ILevelCount {
    level: number;
    /** Source units: one per folder/shortName, whatever companions it has. */
    sources: number;
    /** Every other file (states and definitions in .json, docs, assets). */
    data: number;
}

export interface IFileCounts {
    levels: ILevelCount[];
    sources: number;
    data: number;
    total: number;
}

function liveFilesOf(files: Record<string, IStorFileLike | undefined>, project: number): IStorFileLike[] {
    const out: IStorFileLike[] = [];
    for (const key of Object.keys(files)) {
        const file = files[key];
        if (!file || file.project !== project || file.status === 'deleted') continue;
        out.push(file);
    }
    return out;
}

/**
 * Files of the project per level. A component with `.ts` + `.defs.ts` + `.test.ts` + `.less` + `.html`
 * is ONE source; deleted files and files of other projects are left out. Levels come sorted.
 */
export function countFilesByLevel(files: Record<string, IStorFileLike | undefined>, project: number): IFileCounts {
    const sources = new Map<number, Set<string>>();
    const data = new Map<number, number>();
    for (const file of liveFilesOf(files, project)) {
        const level = Number(file.level) || 0;
        if (SOURCE_EXTENSIONS.has(file.extension)) {
            const units = sources.get(level) ?? new Set<string>();
            units.add(`${file.folder}/${file.shortName}`);
            sources.set(level, units);
        } else {
            data.set(level, (data.get(level) ?? 0) + 1);
        }
    }
    const levelIds = [...new Set([...sources.keys(), ...data.keys()])].sort((a, b) => a - b);
    const levels = levelIds.map(level => ({
        level,
        sources: sources.get(level)?.size ?? 0,
        data: data.get(level) ?? 0,
    }));
    const totalSources = levels.reduce((sum, l) => sum + l.sources, 0);
    const totalData = levels.reduce((sum, l) => sum + l.data, 0);
    return { levels, sources: totalSources, data: totalData, total: totalSources + totalData };
}

function toTime(value: unknown): number | undefined {
    if (typeof value !== 'string' || !value.trim()) return undefined;
    const compact = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(value.trim());
    const time = compact && !value.includes('-')
        ? Date.UTC(+compact[1], +compact[2] - 1, +compact[3], +compact[4], +compact[5], +compact[6])
        : Date.parse(value);
    return Number.isNaN(time) ? undefined : time;
}

/**
 * One change date per live file of the project: its `updatedAt` (set when saved locally), else what
 * `dateOf` knows about it (the repository listing). Files with neither are left out.
 */
export function fileDates(files: Record<string, IStorFileLike | undefined>, project: number,
    dateOf?: (file: IStorFileLike) => string | undefined): string[] {
    const out: string[] = [];
    for (const file of liveFilesOf(files, project)) {
        const time = toTime(file.updatedAt) ?? toTime(dateOf?.(file));
        if (time !== undefined) out.push(new Date(time).toISOString());
    }
    return out;
}

/** The newest of `dates`, else `fallback`; ISO string, or undefined when nothing is a valid date. */
export function latestDate(dates: readonly string[], fallback?: string): string | undefined {
    let newest: number | undefined;
    for (const date of dates) {
        const time = toTime(date);
        if (time !== undefined && (newest === undefined || time > newest)) newest = time;
    }
    if (newest === undefined) newest = toTime(fallback);
    return newest === undefined ? undefined : new Date(newest).toISOString();
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export interface IWeekBucket {
    /** Start of the 7-day window, ISO. */
    start: string;
    count: number;
}

/**
 * Changed files per 7-day window, oldest first, the last window ending at `now`. Dates in the future
 * fall in the last window; dates older than `weeks` windows are dropped.
 */
export function weeklyActivity(dates: readonly string[], now: number, weeks = 12): IWeekBucket[] {
    const buckets: IWeekBucket[] = [];
    for (let i = 0; i < weeks; i++) buckets.push({ start: new Date(now - (weeks - i) * WEEK_MS).toISOString(), count: 0 });
    for (const date of dates) {
        const time = toTime(date);
        if (time === undefined) continue;
        const ago = Math.max(0, Math.floor((now - time) / WEEK_MS));
        if (ago < weeks) buckets[weeks - 1 - ago].count += 1;
    }
    return buckets;
}

export interface IPendingChanges {
    changed: number;
    created: number;
    renamed: number;
    deleted: number;
    total: number;
}

/** Local work not published yet: files of the project whose status is not 'nochange'. */
export function pendingChanges(files: Record<string, IStorFileLike | undefined>, project: number): IPendingChanges {
    const out: IPendingChanges = { changed: 0, created: 0, renamed: 0, deleted: 0, total: 0 };
    for (const key of Object.keys(files)) {
        const file = files[key];
        if (!file || file.project !== project) continue;
        if (file.status === 'changed') out.changed++;
        else if (file.status === 'new') out.created++;
        else if (file.status === 'renamed') out.renamed++;
        else if (file.status === 'deleted') out.deleted++;
        else continue;
        out.total++;
    }
    return out;
}

/** Live files per extension, most frequent first (ties by name). */
export function countByExtension(files: Record<string, IStorFileLike | undefined>, project: number): { extension: string; count: number }[] {
    const counts = new Map<string, number>();
    for (const file of liveFilesOf(files, project)) {
        const ext = file.extension || '(none)';
        counts.set(ext, (counts.get(ext) ?? 0) + 1);
    }
    return [...counts].map(([extension, count]) => ({ extension, count }))
        .sort((a, b) => b.count - a.count || a.extension.localeCompare(b.extension));
}

/** Components (`.ts` files) and how many of them have a `.test.ts` of the same folder/name. */
export function testCoverage(files: Record<string, IStorFileLike | undefined>, project: number): { components: number; tested: number; percent: number } {
    const components = new Set<string>();
    const tests = new Set<string>();
    for (const file of liveFilesOf(files, project)) {
        const id = `${file.level}|${file.folder}/${file.shortName}`;
        if (file.extension === '.ts') components.add(id);
        else if (file.extension === '.test.ts') tests.add(id);
    }
    let tested = 0;
    for (const id of components) if (tests.has(id)) tested++;
    const percent = components.size ? Math.round((tested * 100) / components.size) : 0;
    return { components: components.size, tested, percent };
}

/**
 * Live files of each module per level. A file belongs to the module named by the first segment of
 * its folder; files outside every module are not counted.
 */
export function countByModule(files: Record<string, IStorFileLike | undefined>, project: number,
    moduleNames: readonly string[]): Record<string, Record<number, number>> {
    const out: Record<string, Record<number, number>> = {};
    for (const name of moduleNames) out[name] = {};
    for (const file of liveFilesOf(files, project)) {
        const head = (file.folder || '').split('/')[0];
        const counts = out[head];
        if (!counts || !Object.prototype.hasOwnProperty.call(out, head)) continue;
        const level = Number(file.level) || 0;
        counts[level] = (counts[level] ?? 0) + 1;
    }
    return out;
}

/**
 * The chart series of a level, fixed per level so a missing level never repaints the others.
 * 0 (project root) is neutral.
 */
export function levelSeries(level: number): string {
    const map: Record<number, string> = { 0: 'neutral', 1: 'series-1', 2: 'series-2', 3: 'series-5', 4: 'series-3', 5: 'series-4', 6: 'series-6', 7: 'series-6' };
    return map[level] ?? 'neutral';
}

export interface IModuleSummary {
    name: string;
    hasBackend: boolean;
    /** `backend.routeKeys` of the module. */
    routes: number;
}

/** `modules[]` of the project config (l5/project.json); entries without a name are skipped. */
export function summarizeModules(config: unknown): IModuleSummary[] {
    const modules = (config as { modules?: unknown } | undefined)?.modules;
    if (!Array.isArray(modules)) return [];
    const out: IModuleSummary[] = [];
    for (const item of modules) {
        const name = typeof item?.moduleName === 'string' ? item.moduleName.trim() : '';
        if (!name) continue;
        const routeKeys = item.backend?.routeKeys;
        out.push({ name, hasBackend: !!item.backend, routes: Array.isArray(routeKeys) ? routeKeys.length : 0 });
    }
    return out;
}

export interface ILanguageSummary {
    code: string;
    name: string;
}

/** `languages[]` of the project config; the name falls back to the code. */
export function summarizeLanguages(config: unknown): ILanguageSummary[] {
    const languages = (config as { languages?: unknown } | undefined)?.languages;
    if (!Array.isArray(languages)) return [];
    const out: ILanguageSummary[] = [];
    for (const item of languages) {
        const code = typeof item?.language === 'string' ? item.language.trim() : '';
        if (!code) continue;
        const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim() : code;
        out.push({ code, name });
    }
    return out;
}

export interface IDesignSystemSummary {
    name: string;
    isDefault: boolean;
}

/**
 * The entries of the project's designSystem.ts, in file order, without blanks or repeats. The default
 * is the entry marked `isDefault`; without a mark, the one with dsIndex "1"; else the first — the same
 * choice the runtime makes.
 */
export function summarizeDesignSystems(themes: readonly unknown[] | undefined): IDesignSystemSummary[] {
    if (!Array.isArray(themes)) return [];
    const entries: { name: string; dsIndex: string; marked: boolean }[] = [];
    const seen = new Set<string>();
    for (const theme of themes) {
        const t = theme as { themeName?: unknown; dsIndex?: unknown; isDefault?: unknown } | undefined;
        const name = typeof t?.themeName === 'string' ? t.themeName.trim() : '';
        if (!name || seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());
        entries.push({ name, dsIndex: t?.dsIndex === undefined ? '' : String(t.dsIndex), marked: t?.isDefault === true });
    }
    let defaultAt = entries.findIndex(e => e.marked);
    if (defaultAt < 0) defaultAt = entries.findIndex(e => e.dsIndex === '1');
    if (defaultAt < 0 && entries.length) defaultAt = 0;
    return entries.map((e, i) => ({ name: e.name, isDefault: i === defaultAt }));
}

/** Share of each level in the total, in whole percent, summing to 100 (largest remainder). */
export function levelShares(levels: readonly ILevelCount[]): { level: number; count: number; percent: number }[] {
    const counts = levels.map(l => ({ level: l.level, count: l.sources + l.data }));
    const total = counts.reduce((sum, c) => sum + c.count, 0);
    if (!total) return counts.map(c => ({ ...c, percent: 0 }));
    const raw = counts.map(c => (c.count * 100) / total);
    const floors = raw.map(Math.floor);
    let rest = 100 - floors.reduce((sum, v) => sum + v, 0);
    const order = raw.map((v, i) => ({ i, frac: v - Math.floor(v) })).sort((a, b) => b.frac - a.frac);
    for (const { i } of order) {
        if (rest <= 0) break;
        floors[i] += 1;
        rest -= 1;
    }
    return counts.map((c, i) => ({ ...c, percent: floors[i] }));
}

/** "3 days ago" / "há 3 dias" for an ISO date, relative to `now`. */
export function relativeTime(iso: string | undefined, now: number, lang: string): string {
    const time = toTime(iso);
    if (time === undefined) return '';
    const seconds = Math.round((time - now) / 1000);
    const units: [Intl.RelativeTimeFormatUnit, number][] = [
        ['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60],
    ];
    const format = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
    for (const [unit, size] of units) {
        if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
    }
    return format.format(0, 'minute');
}

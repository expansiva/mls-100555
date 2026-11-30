/// <mls fileReference="_100555_/l2/pluginProject/pluginProjectFindFilesCore.ts" enhancement="_blank" />

// Pure search logic of the "Find in Files" plugin: no DOM, no mls globals, so it runs under node:test.

export interface IStorFileLike {
    project: number;
    level: number;
    folder: string;
    shortName: string;
    extension: string;
    status?: string;
}

export interface ISearchOptions {
    regex: boolean;
    caseSensitive: boolean;
}

export type Range = [start: number, end: number];

export interface IMatcher {
    ok: boolean;
    /** 'empty' | 'invalid' when ok is false */
    reason?: 'empty' | 'invalid';
    /** browser message for an invalid regex */
    error?: string;
    ranges(line: string): Range[];
}

export interface ILineMatch {
    line: number;
    column: number;
    /** text shown for the line, possibly cut around the first match */
    text: string;
    /** match ranges inside `text` */
    ranges: Range[];
}

export interface IFileMatches {
    matches: ILineMatch[];
    /** total occurrences in the file, including the ones past the per-file limit */
    total: number;
}

export const FILE_TYPES = ['.ts', '.defs.ts', '.test.ts', '.less', '.html', '.json'] as const;

const MAX_LINE_TEXT = 200;
const CONTEXT_BEFORE = 40;

function escapeRegExp(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds the matcher for one search. Plain text is escaped and matched literally; with `regex`
 * the text is the pattern itself (no slashes). Empty text and invalid patterns come back with
 * ok=false so the caller can refuse to search instead of matching everything.
 */
export function buildMatcher(text: string, options: ISearchOptions): IMatcher {
    const none: IMatcher['ranges'] = () => [];
    if (!text) return { ok: false, reason: 'empty', ranges: none };

    const flags = 'g' + (options.caseSensitive ? '' : 'i');
    let re: RegExp;
    try {
        re = new RegExp(options.regex ? text : escapeRegExp(text), flags);
    } catch (err: any) {
        return { ok: false, reason: 'invalid', error: String(err?.message || err), ranges: none };
    }

    return {
        ok: true,
        ranges(line: string): Range[] {
            const found: Range[] = [];
            re.lastIndex = 0;
            let m: RegExpExecArray | null;
            while ((m = re.exec(line)) !== null) {
                if (m[0].length === 0) {
                    // a pattern like /x*/ matches the empty string: skip it, never loop
                    re.lastIndex++;
                    continue;
                }
                found.push([m.index, m.index + m[0].length]);
            }
            return found;
        },
    };
}

/** Live files of the chosen projects and extensions, sorted by key. Deleted files never count. */
export function candidateFiles(
    files: Record<string, IStorFileLike>,
    filter: { projects: number[]; extensions: string[] },
): string[] {
    const projects = new Set(filter.projects);
    const extensions = new Set(filter.extensions);
    return Object.keys(files)
        .filter(key => {
            const f = files[key];
            return !!f && f.status !== 'deleted' && projects.has(f.project) && extensions.has(f.extension);
        })
        .sort((a, b) => a.localeCompare(b));
}

/** Cuts long lines around the first match, shifting the ranges to the cut text. */
function clip(line: string, ranges: Range[]): { text: string; ranges: Range[] } {
    if (line.length <= MAX_LINE_TEXT) return { text: line, ranges };
    const start = Math.max(0, Math.min(ranges[0][0] - CONTEXT_BEFORE, line.length - MAX_LINE_TEXT));
    const end = Math.min(line.length, start + MAX_LINE_TEXT);
    const prefix = start > 0 ? '…' : '';
    const suffix = end < line.length ? '…' : '';
    const shift = prefix.length - start;
    const kept = ranges
        .filter(([a, b]) => a < end && b > start)
        .map(([a, b]) => [Math.max(a, start) + shift, Math.min(b, end) + shift] as Range);
    return { text: prefix + line.slice(start, end) + suffix, ranges: kept };
}

/** Every matching line of one file (CRLF tolerant), at most `maxPerFile` lines kept. */
export function searchContent(content: string, matcher: IMatcher, maxPerFile = 50): IFileMatches {
    const result: IFileMatches = { matches: [], total: 0 };
    if (!matcher.ok || !content) return result;
    const lines = content.replace(/\r\n?/g, '\n').split('\n');
    for (let i = 0; i < lines.length; i++) {
        const ranges = matcher.ranges(lines[i]);
        if (!ranges.length) continue;
        result.total += ranges.length;
        if (result.matches.length >= maxPerFile) continue;
        const clipped = clip(lines[i], ranges);
        result.matches.push({ line: i + 1, column: ranges[0][0] + 1, text: clipped.text, ranges: clipped.ranges });
    }
    return result;
}

/** Splits a line into plain and highlighted pieces, for rendering with <mark>. */
export function splitByRanges(text: string, ranges: Range[]): { text: string; hit: boolean }[] {
    const parts: { text: string; hit: boolean }[] = [];
    let pos = 0;
    for (const [a, b] of ranges) {
        if (a > pos) parts.push({ text: text.slice(pos, a), hit: false });
        if (b > Math.max(a, pos)) parts.push({ text: text.slice(Math.max(a, pos), b), hit: true });
        pos = Math.max(pos, b);
    }
    if (pos < text.length) parts.push({ text: text.slice(pos), hit: false });
    return parts;
}

/**
 * Runs `worker` over `items` with at most `limit` in flight. Stops taking new items once
 * `shouldStop()` turns true, so a cancelled search does not keep reading files.
 */
export async function runLimited<T>(
    items: T[],
    limit: number,
    worker: (item: T, index: number) => Promise<void>,
    shouldStop: () => boolean = () => false,
): Promise<void> {
    let next = 0;
    const lanes = Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, async () => {
        while (next < items.length && !shouldStop()) {
            const index = next++;
            await worker(items[index], index);
        }
    });
    await Promise.all(lanes);
}

/** "project / folder / name.ext" for display; level stays in the key. */
export function displayPath(file: IStorFileLike): string {
    const name = file.shortName + file.extension;
    return [String(file.project), file.folder, name].filter(Boolean).join(' / ');
}

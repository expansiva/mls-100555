/// <mls fileReference="_100555_/l2/pluginSystem/pluginSystemLanguageCore.ts" enhancement="_blank" />

// Pure helpers for the language plugin. The runtime source of truth is mls.sites
// (getLanguage / setLanguage / listLanguages); localStorage.userSettings only keeps the
// user's choice across reloads, because collabInit (100554) reads it at boot.

export const DEFAULT_OPTION = 'default';

// Used only when mls.sites has not registered any language (no runtime shell mounted).
export const FALLBACK_LANGUAGES: readonly string[] = ['pt-BR', 'en-US'];

// collabInit only accepts these exact tags; any other value is ignored at boot.
const BOOT_TAGS: Record<string, string> = { pt: 'pt-BR', en: 'en-US' };

export interface IUserSettings {
    language?: string;
    [key: string]: unknown;
}

function normalize(language: string): string {
    return language.trim().replace(/_/gu, '-').toLowerCase();
}

function primary(language: string): string {
    return normalize(language).split('-')[0];
}

/** Parses localStorage.userSettings; anything unreadable becomes an empty object. */
export function parseUserSettings(raw: string | null | undefined): IUserSettings {
    if (!raw) return {};
    try {
        const data = JSON.parse(raw);
        return data && typeof data === 'object' && !Array.isArray(data) ? data as IUserSettings : {};
    } catch {
        return {};
    }
}

/** The saved choice, or 'default' when there is none. */
export function readSavedLanguage(raw: string | null | undefined): string {
    const language = parseUserSettings(raw).language;
    return typeof language === 'string' && language.trim() ? language.trim() : DEFAULT_OPTION;
}

/** Tag written to userSettings: the one collabInit understands when the primary subtag matches. */
export function toStoredLanguage(language: string): string {
    if (language === DEFAULT_OPTION) return DEFAULT_OPTION;
    const boot = BOOT_TAGS[primary(language)];
    if (boot) return boot;
    const [lang, ...rest] = normalize(language).split('-');
    return [lang, ...rest.map((part) => (part.length === 2 ? part.toUpperCase() : part))].join('-');
}

/** Returns the new userSettings JSON, keeping any other field already stored. */
export function writeSavedLanguage(raw: string | null | undefined, language: string): string {
    const data = parseUserSettings(raw);
    data.language = toStoredLanguage(language);
    return JSON.stringify(data);
}

/** Runtime languages when mls.sites has them, otherwise the legacy fixed list. */
export function listLanguageOptions(sitesLanguages: readonly string[] | undefined): string[] {
    const list = (sitesLanguages ?? []).filter((language) => typeof language === 'string' && language.trim());
    return list.length > 0 ? [...new Set(list)] : [...FALLBACK_LANGUAGES];
}

/** Same matching rule as mls.sites: exact tag first, then the primary subtag. */
export function resolveLanguage(languages: readonly string[], requested: string | undefined): string | undefined {
    if (!requested || requested === DEFAULT_OPTION) return undefined;
    const wanted = normalize(requested);
    if (!wanted) return undefined;
    return languages.find((language) => normalize(language) === wanted)
        ?? languages.find((language) => primary(language) === primary(wanted));
}

/** Language to apply: the saved one, or the browser's for 'default', or the first available. */
export function languageToApply(
    languages: readonly string[],
    saved: string,
    navigatorLanguage: string,
): string | undefined {
    if (saved !== DEFAULT_OPTION) {
        const match = resolveLanguage(languages, saved);
        if (match) return match;
    }
    return resolveLanguage(languages, navigatorLanguage) ?? languages[0];
}

/** Option the select should show: 'default', or the option matching the saved tag. */
export function selectedOption(languages: readonly string[], saved: string): string {
    if (saved === DEFAULT_OPTION) return DEFAULT_OPTION;
    return resolveLanguage(languages, saved) ?? DEFAULT_OPTION;
}

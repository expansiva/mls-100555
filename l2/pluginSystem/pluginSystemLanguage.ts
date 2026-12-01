/// <mls fileReference="_100555_/l2/pluginSystem/pluginSystemLanguage.ts" enhancement="_102027_/l2/enhancementLit" />

import { html, svg, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { PluginBaseModule } from '/_102027_/l2/pluginBaseModule.js';
import { getMessageKey } from '/_102029_/l2/libCommom.js';
import {
    DEFAULT_OPTION,
    languageToApply,
    listLanguageOptions,
    readSavedLanguage,
    selectedOption,
    toStoredLanguage,
    writeSavedLanguage,
} from '/_100555_/l2/pluginSystem/pluginSystemLanguageCore.js';

/// **collab_i18n_start**
const message_pt = {
    languageLabel: 'Idioma',
    subtitle: 'Idioma da interface do Studio.',
    defaultLabel: 'Padrão do navegador',
    detected: 'Detectado',
    save: 'Salvar',
    cancel: 'Cancelar',
    saved: 'Idioma salvo:',
    reload: 'Recarregar a página',
    reloadHint: 'Se alguma parte continuar no idioma anterior, recarregue a página.',
    foot: 'Cada idioma aparece no próprio idioma, com o nome traduzido embaixo.',
}

const message_en = {
    languageLabel: 'Language',
    subtitle: 'Language of the Studio interface.',
    defaultLabel: 'Browser default',
    detected: 'Detected',
    save: 'Save',
    cancel: 'Cancel',
    saved: 'Language saved:',
    reload: 'Reload the page',
    reloadHint: 'If some part still shows the previous language, reload the page.',
    foot: 'Each language shows in its own language, with the translated name below.',
}

type MessageType = typeof message_en;

const messages: { [key: string]: MessageType } = {
    'en': message_en,
    'pt': message_pt
}
/// **collab_i18n_end**

const USER_SETTINGS_KEY = 'userSettings';

// Same name as USER_SETTINGS_CHANGED_EVENT in _100554_/l2/serviceUser.ts (the panel refreshes the row value).
const USER_SETTINGS_CHANGED_EVENT = 'collab-user-settings-changed';

type SitesLanguageControls = {
    getLanguage?: () => string | undefined;
    setLanguage?: (language: string) => void;
    listLanguages?: () => string[];
};

type FindLanguage = (code: string) => { svg: string } | undefined;

function getSites(): SitesLanguageControls | undefined {
    return (globalThis as { mls?: { sites?: SitesLanguageControls } }).mls?.sites;
}

function runtimeLanguages(): string[] {
    try {
        const list = getSites()?.listLanguages?.();
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
}

function readStorage(): string | null {
    try {
        return localStorage.getItem(USER_SETTINGS_KEY);
    } catch {
        return null;
    }
}

/** Name of a language written in another language ("Português (Brasil)" in pt, "Portuguese (Brazil)" in en). */
function languageName(language: string, inLanguage: string): string {
    try {
        const name = new Intl.DisplayNames([inLanguage], { type: 'language' }).of(language);
        if (name && name.toLowerCase() !== language.toLowerCase()) {
            return name.charAt(0).toLocaleUpperCase(inLanguage) + name.slice(1);
        }
    } catch {
        // Unknown tag or no Intl.DisplayNames: show the tag alone.
    }
    return language;
}

function uiMessages(): { lang: string; msg: MessageType } {
    const lang = getMessageKey(messages);
    return { lang, msg: messages[lang] ?? message_en };
}

/** Re-renders every Lit component of the page, shadow roots included. */
function requestUpdateEverywhere(root: Document | ShadowRoot = document) {
    for (const element of Array.from(root.querySelectorAll('*'))) {
        const component = element as Element & { requestUpdate?: () => void };
        if (typeof component.requestUpdate === 'function') component.requestUpdate();
        if (element.shadowRoot) requestUpdateEverywhere(element.shadowRoot);
    }
}

// The flags table is large (all languages); load it once, on demand.
let findLanguagePromise: Promise<FindLanguage | undefined> | undefined;
function loadFindLanguage(): Promise<FindLanguage | undefined> {
    findLanguagePromise ??= import('/_102027_/l2/collabLanguages.js')
        .then((module) => module.findLanguageByCode as FindLanguage)
        .catch((error) => {
            console.error('[pluginSystemLanguage] could not load collabLanguages', error);
            return undefined;
        });
    return findLanguagePromise;
}

export const pluginData: mls.plugin.IPluginData & { getTitle(): string; getSummary(): string } = {
    title: "Language",
    getSvg(): TemplateResult {
        return svg`
        <svg width="22px" height="22px" viewBox="0 0 24 24" role="img" xmlns="http://www.w3.org/2000/svg" aria-labelledby="languageIconTitle" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"> <title id="languageIconTitle">Language</title> <circle cx="12" cy="12" r="10"/> <path d="M12,22 C14.6666667,19.5757576 16,16.2424242 16,12 C16,7.75757576 14.6666667,4.42424242 12,2 C9.33333333,4.42424242 8,7.75757576 8,12 C8,16.2424242 9.33333333,19.5757576 12,22 Z"/> <path d="M2.5 9L21.5 9M2.5 15L21.5 15"/> </svg>
    `;
    },
    /** Localized row title for the user settings panel. */
    getTitle(): string {
        return uiMessages().msg.languageLabel;
    },
    /** Current choice for the user settings panel ("Português (Brasil)" or "Browser default"). */
    getSummary(): string {
        const { lang, msg } = uiMessages();
        const saved = readSavedLanguage(readStorage());
        if (saved === DEFAULT_OPTION) return msg.defaultLabel;
        return languageName(saved, lang);
    },
};

@customElement('plugin-system--plugin-system-language-100555')
export class PluginSystemLanguage100555 extends PluginBaseModule {

    private msg: MessageType = messages['en'];

    @property({ type: Boolean }) autoPrepare: boolean = false;

    /** Saved choice from userSettings: 'default' or a language tag. */
    @property() actualLanguage: string = DEFAULT_OPTION;

    /** Option picked but not saved yet; empty when nothing changed. */
    @state() private pending = '';

    /** Confirmation shown after saving; empty hides it. */
    @state() private status = '';

    @state() private findLanguage: FindLanguage | undefined;

    connectedCallback() {
        super.connectedCallback();
        this.actualLanguage = readSavedLanguage(readStorage());
        loadFindLanguage().then((find) => { this.findLanguage = find; });
    }

    firstUpdated() {
        if (!this.autoPrepare) return;
        this.prepare();
    }

    async prepare() {
        await this.init();
    }

    private async init() {

    }

    render(): TemplateResult {
        const lang = this.getMessageKey(messages);
        this.msg = messages[lang];
        const options = listLanguageOptions(runtimeLanguages());
        const saved = selectedOption(options, this.actualLanguage);
        const selected = this.pending || saved;
        const detected = languageToApply(options, DEFAULT_OPTION, navigator.language || '');
        const dirty = !!this.pending && this.pending !== saved;

        return html`
            <div class="plugin-container">
                <div class="lang-head">
                    <span class="lang-head-ico">${pluginData.getSvg()}</span>
                    <div>
                        <h3>${this.msg.languageLabel}</h3>
                        <p>${this.msg.subtitle}</p>
                    </div>
                </div>
                <div class="lang-options" role="radiogroup" aria-label=${this.msg.languageLabel}>
                    ${this.renderOption(DEFAULT_OPTION, selected, this.msg.defaultLabel,
                        detected ? `${this.msg.detected}: ${languageName(detected, lang)}` : '', '')}
                    ${options.map((language) => this.renderOption(
                        language,
                        selected,
                        languageName(language, language),
                        languageName(language, lang),
                        language,
                    ))}
                </div>
                <div class="lang-actions">
                    <button class="lang-save" ?disabled=${!dirty} @click=${this.save}>${this.msg.save}</button>
                    ${dirty ? html`<button class="lang-cancel" @click=${this.cancel}>${this.msg.cancel}</button>` : html``}
                </div>
                ${this.status ? html`
                    <div class="lang-status" role="status">
                        <span>✓ ${this.status}</span>
                        <span class="lang-status-hint">${this.msg.reloadHint}
                            <button class="lang-link" @click=${() => location.reload()}>${this.msg.reload}</button>
                        </span>
                    </div>` : html``}
                <div class="lang-foot">${this.msg.foot}</div>
            </div>
        `;
    }

    private renderOption(value: string, selected: string, name: string, detail: string, tag: string): TemplateResult {
        const isSelected = value === selected;
        return html`
            <button
                class="lang-option ${isSelected ? 'selected' : ''}"
                role="radio"
                aria-checked=${isSelected ? 'true' : 'false'}
                data-value=${value}
                @click=${() => this.pick(value)}>
                <span class="lang-radio"></span>
                <span class="lang-flag">${this.renderFlag(value)}</span>
                <span class="lang-text">
                    <span class="lang-name">${name}</span>
                    ${detail && detail !== name ? html`<span class="lang-detail">${detail}</span>` : html``}
                </span>
                ${tag ? html`<span class="lang-tag">${tag}</span>` : html``}
            </button>
        `;
    }

    private renderFlag(value: string): TemplateResult {
        if (value === DEFAULT_OPTION) return pluginData.getSvg();
        // en-US/pt-BR style tags find the country flag; a bare primary tag ('pt') finds its main one.
        const entry = this.findLanguage?.(toStoredLanguage(value)) ?? this.findLanguage?.(value);
        // Trusted static data from collabLanguages.ts (flag SVG markup).
        return entry?.svg ? html`${unsafeHTML(entry.svg)}` : html``;
    }

    private pick(value: string) {
        this.status = '';
        const options = listLanguageOptions(runtimeLanguages());
        this.pending = value === selectedOption(options, this.actualLanguage) ? '' : value;
    }

    private cancel() {
        this.pending = '';
    }

    private save() {
        const value = this.pending;
        if (!value) return;
        this.pending = '';
        this.saveLanguage(value);
        const applied = this.applyLanguage(value);

        const lang = this.getMessageKey(messages);
        const label = value === DEFAULT_OPTION ? messages[lang].defaultLabel : languageName(applied ?? value, lang);
        this.status = `${messages[lang].saved} ${label}`;
        window.dispatchEvent(new CustomEvent(USER_SETTINGS_CHANGED_EVENT, { detail: { setting: 'language' } }));
    }

    /**
     * Applies the choice without reloading. With runtime languages (mls.sites) the shell owns the
     * switch; without them the document language is the interface language, set here directly.
     * The 102033 shell reads userSettings again on the next boot.
     */
    private applyLanguage(value: string): string | undefined {
        const sites = getSites();
        const languages = runtimeLanguages();
        if (languages.length > 0 && typeof sites?.setLanguage === 'function') {
            const target = languageToApply(languages, value, navigator.language || '');
            if (target) {
                try {
                    sites.setLanguage(target);
                } catch (error) {
                    console.error('[pluginSystemLanguage] mls.sites.setLanguage failed', error);
                }
            }
            requestUpdateEverywhere();
            return target;
        }

        const target = value === DEFAULT_OPTION ? (navigator.language || 'en-US') : toStoredLanguage(value);
        document.documentElement.lang = target;
        requestUpdateEverywhere();
        return target;
    }

    private saveLanguage(language: string) {
        const next = writeSavedLanguage(readStorage(), language);
        try {
            localStorage.setItem(USER_SETTINGS_KEY, next);
        } catch (error) {
            console.error('[pluginSystemLanguage] could not save userSettings', error);
        }
        this.actualLanguage = readSavedLanguage(next);
    }
}

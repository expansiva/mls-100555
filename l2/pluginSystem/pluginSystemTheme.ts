/// <mls fileReference="_100555_/l2/pluginSystem/pluginSystemTheme.ts" enhancement="_102027_/l2/enhancementLit" />

import { html, svg, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { PluginBaseModule } from '/_102027_/l2/pluginBaseModule.js';
import { getMessageKey } from '/_102029_/l2/libCommom.js';

/// **collab_i18n_start**
const message_pt = {
    themeLabel: 'Tema',
    subtitleStudio: 'Claro ou escuro no Studio. O app mantém o tema dele.',
    subtitleApp: 'Claro ou escuro neste app.',
    themeOptSystem: 'Padrão do sistema',
    themeOptSystemDetail: 'Segue o sistema operacional (agora: {theme})',
    themeOptLight: 'Claro',
    themeOptDark: 'Escuro',
    save: 'Salvar',
    cancel: 'Cancelar',
    saved: 'Tema salvo:',
}

const message_en = {
    themeLabel: 'Theme',
    subtitleStudio: 'Light or dark in the Studio. The app keeps its own theme.',
    subtitleApp: 'Light or dark in this app.',
    themeOptSystem: 'System default',
    themeOptSystemDetail: 'Follows the operating system (now: {theme})',
    themeOptLight: 'Light',
    themeOptDark: 'Dark',
    save: 'Save',
    cancel: 'Cancel',
    saved: 'Theme saved:',
}

type MessageType = typeof message_en;

const messages: { [key: string]: MessageType } = {
    'en': message_en,
    'pt': message_pt
}
/// **collab_i18n_end**

type ThemeChoice = 'system' | 'light' | 'dark';

type StudioThemeModule = {
    isStudioThemeActive(): boolean;
    getStudioTheme(): 'light' | 'dark';
    getStudioThemeChoice(): ThemeChoice | null;
    setStudioTheme(choice: ThemeChoice): 'light' | 'dark';
    getAppThemeChoice(): ThemeChoice;
    setAppTheme(choice: ThemeChoice): 'light' | 'dark';
};

// Same keys and marker as _102033_/l2/cbe/studioTheme.ts; read here only for the synchronous
// panel summary (the module itself is loaded on demand).
const STUDIO_THEME_KEY = 'collab_studio_theme';
const APP_THEME_KEY = 'collab_app_theme';
const APP_THEME_ATTR = 'data-studio-app-theme';

// Same name as USER_SETTINGS_CHANGED_EVENT in _100554_/l2/serviceUser.ts (the panel refreshes the row value).
const USER_SETTINGS_CHANGED_EVENT = 'collab-user-settings-changed';

const CHOICES: ThemeChoice[] = ['system', 'light', 'dark'];

function loadThemeModule(): Promise<StudioThemeModule | undefined> {
    return import('/_102033_/l2/cbe/studioTheme.js')
        .then((module) => module as unknown as StudioThemeModule)
        .catch((error) => {
            console.error('[pluginSystemTheme] could not load studioTheme', error);
            return undefined;
        });
}

function readKey(key: string): string | null {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function systemTheme(): 'light' | 'dark' {
    try {
        return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
        return 'light';
    }
}

/** The saved choice for what is on screen: the studio's while in studio mode, the app's otherwise. */
function savedChoice(): ThemeChoice {
    const inStudio = typeof document !== 'undefined' && document.documentElement.hasAttribute(APP_THEME_ATTR);
    const value = readKey(inStudio ? STUDIO_THEME_KEY : APP_THEME_KEY);
    if (value === 'light' || value === 'dark' || value === 'system') return value;
    if (inStudio) return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    return 'system';
}

function choiceLabel(choice: ThemeChoice, msg: MessageType): string {
    if (choice === 'light') return msg.themeOptLight;
    if (choice === 'dark') return msg.themeOptDark;
    return msg.themeOptSystem;
}

export const pluginData: mls.plugin.IPluginData & { getTitle(): string; getSummary(): string } = {
    title: "Theme",
    getSvg(): TemplateResult {
        return svg`
    <svg width="22px" height="22px" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="9"/>
        <path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>
    </svg>
    `;
    },
    /** Localized row title for the user settings panel. */
    getTitle(): string {
        return messages[getMessageKey(messages)].themeLabel;
    },
    /** Current choice for the user settings panel ("Escuro", "Claro" or "Padrão do sistema"). */
    getSummary(): string {
        return choiceLabel(savedChoice(), messages[getMessageKey(messages)]);
    },
};

@customElement('plugin-system--plugin-system-theme-100555')
export class PluginSystemTheme100555 extends PluginBaseModule {

    private msg: MessageType = messages['en'];

    @property({ type: Boolean }) autoPrepare: boolean = false;

    /** Saved choice: 'system', 'light' or 'dark'. */
    @property() actualTheme: ThemeChoice = 'system';

    /** Option picked but not saved yet; empty when nothing changed. */
    @state() private pending: ThemeChoice | '' = '';

    /** Confirmation shown after saving; empty hides it. */
    @state() private status = '';

    @state() private themeModule: StudioThemeModule | undefined;

    /** Resolves once the theme module is loaded and the saved choice is read. */
    public ready: Promise<void> = Promise.resolve();

    connectedCallback() {
        super.connectedCallback();
        this.actualTheme = savedChoice();
        this.ready = loadThemeModule().then((module) => {
            this.themeModule = module;
            this.actualTheme = this.readChoice();
        });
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
        const selected = this.pending || this.actualTheme;
        const dirty = !!this.pending && this.pending !== this.actualTheme;
        const inStudio = this.inStudio();

        return html`
            <div class="plugin-container">
                <div class="theme-head">
                    <span class="theme-head-ico">${pluginData.getSvg()}</span>
                    <div>
                        <h3>${this.msg.themeLabel}</h3>
                        <p>${inStudio ? this.msg.subtitleStudio : this.msg.subtitleApp}</p>
                    </div>
                </div>
                <div class="theme-options" role="radiogroup" aria-label=${this.msg.themeLabel}>
                    ${CHOICES.map((choice) => this.renderOption(choice, selected))}
                </div>
                <div class="theme-actions">
                    <button class="theme-save" ?disabled=${!dirty || !this.themeModule} @click=${this.save}>${this.msg.save}</button>
                    ${dirty ? html`<button class="theme-cancel" @click=${this.cancel}>${this.msg.cancel}</button>` : html``}
                </div>
                ${this.status ? html`<div class="theme-status" role="status">✓ ${this.status}</div>` : html``}
            </div>
        `;
    }

    private renderOption(choice: ThemeChoice, selected: ThemeChoice): TemplateResult {
        const isSelected = choice === selected;
        const detail = choice === 'system'
            ? this.msg.themeOptSystemDetail.replace('{theme}', choiceLabel(systemTheme(), this.msg).toLowerCase())
            : '';
        return html`
            <button
                class="theme-option ${isSelected ? 'selected' : ''}"
                role="radio"
                aria-checked=${isSelected ? 'true' : 'false'}
                data-value=${choice}
                @click=${() => this.pick(choice)}>
                <span class="theme-radio"></span>
                <span class="theme-swatch ${choice}">${this.choiceIcon(choice)}</span>
                <span class="theme-text">
                    <span class="theme-name">${choiceLabel(choice, this.msg)}</span>
                    ${detail ? html`<span class="theme-detail">${detail}</span>` : html``}
                </span>
            </button>
        `;
    }

    private choiceIcon(choice: ThemeChoice): TemplateResult {
        if (choice === 'light') {
            return svg`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
        }
        if (choice === 'dark') {
            return svg`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>`;
        }
        return svg`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>`;
    }

    private inStudio(): boolean {
        if (this.themeModule) return this.themeModule.isStudioThemeActive();
        return document.documentElement.hasAttribute(APP_THEME_ATTR);
    }

    private readChoice(): ThemeChoice {
        const module = this.themeModule;
        if (!module) return savedChoice();
        if (module.isStudioThemeActive()) return module.getStudioThemeChoice() ?? module.getStudioTheme();
        return module.getAppThemeChoice();
    }

    private pick(choice: ThemeChoice) {
        this.status = '';
        this.pending = choice === this.actualTheme ? '' : choice;
    }

    private cancel() {
        this.pending = '';
    }

    private save() {
        const choice = this.pending;
        const module = this.themeModule;
        if (!choice || !module) return;
        this.pending = '';
        // Studio mode: the studio's own theme (the app gets its theme back on leaving).
        // Otherwise: the app's theme, which bootstrap applies before first paint.
        if (module.isStudioThemeActive()) module.setStudioTheme(choice);
        else module.setAppTheme(choice);
        this.actualTheme = choice;
        this.status = `${this.msg.saved} ${choiceLabel(choice, this.msg)}`;
        window.dispatchEvent(new CustomEvent(USER_SETTINGS_CHANGED_EVENT, { detail: { setting: 'theme' } }));
    }
}

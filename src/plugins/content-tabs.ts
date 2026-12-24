/**
 * markdown-it plugin for Material for MkDocs content tabs.
 *
 * Syntax:
 *   === "Tab 1"
 *       Content for tab 1
 *
 *   === "Tab 2"
 *       Content for tab 2
 *
 *   ===! "Tab"  starts a new set, ===+ "Tab" is selected by default
 *
 * Titles can contain inline Markdown. Uses CSS-only radio-input approach for tab switching in the preview.
 */

import { ensureEnv, getLine, pushInline, tokenizeRange } from './block-utils';
import { Project } from '../project';

const TAB_RE = /^===(!?\+?|\+!)\s+"(.+)"\s*$/;

export interface TabInfo {
    title: string;
    selected: boolean;
    contentStart: number;
    contentEnd: number;
}

function contentTabsRule(state: any, startLine: number, endLine: number, silent: boolean): boolean {
    const lineText = getLine(state, startLine);
    const match = lineText.match(TAB_RE);
    if (!match) return false;

    if (silent) return true;

    const parentIndent = state.sCount[startLine];
    const contentIndent = parentIndent + 4;

    // Collect all tabs in this group
    const tabs: TabInfo[] = [];
    let currentLine = startLine;

    while (currentLine < endLine) {
        const lt = getLine(state, currentLine);
        const tabMatch = lt.match(TAB_RE);
        if (!tabMatch) break;
        if (tabs.length > 0 && tabMatch[1].includes('!')) break;

        const selected = tabMatch[1].includes('+');
        const title = tabMatch[2];
        const contentStart = currentLine + 1;

        // Find end of this tab's content
        let contentEnd = contentStart;
        while (contentEnd < endLine) {
            const nextTabMatch = getLine(state, contentEnd).match(TAB_RE);
            if (nextTabMatch && state.sCount[contentEnd] <= parentIndent) {
                break;
            }
            if (state.sCount[contentEnd] < contentIndent &&
                state.src.slice(state.bMarks[contentEnd], state.eMarks[contentEnd]).trim().length > 0 &&
                !getLine(state, contentEnd).match(TAB_RE)) {
                break;
            }
            contentEnd++;
        }

        tabs.push({ title, selected, contentStart, contentEnd });
        currentLine = contentEnd;
    }

    if (tabs.length === 0) return false;

    pushTabs(state, tabs, contentIndent, [startLine, currentLine]);

    state.line = currentLine;
    return true;
}

/** Emits the tokens of a tab set. Also used by the PyMdown blocks plugin. */
export function pushTabs(state: any, tabs: TabInfo[], indent: number, map: [number, number]): void {
    // Numbered per document, so that ids don't change every time the preview updates
    const setId = state.env.mkdocsTabSets = (state.env.mkdocsTabSets ?? -1) + 1;
    const selected = Math.max(0, tabs.findIndex(tab => tab.selected));

    const open = state.push('tabbed_set_open', 'div', 1);
    open.block = true;
    open.map = map;

    // Emit all inputs first, then all labels (CSS nth-child selectors depend on this order)
    tabs.forEach((_tab, tabIndex) => {
        state.push('tabbed_input', 'input', 0).meta = { setId, tabIndex, checked: tabIndex === selected };
    });
    tabs.forEach((tab, tabIndex) => {
        state.push('tabbed_label_open', 'label', 1).meta = { setId, tabIndex };
        pushInline(state, tab.title);
        state.push('tabbed_label_close', 'label', -1);
    });

    state.push('tabbed_content_open', 'div', 1).block = true;
    for (const tab of tabs) {
        state.push('tabbed_block_open', 'div', 1).block = true;
        tokenizeRange(state, tab.contentStart, tab.contentEnd, indent);
        state.push('tabbed_block_close', 'div', -1).block = true;
    }
    state.push('tabbed_content_close', 'div', -1);
    state.push('tabbed_set_close', 'div', -1);
}

export function contentTabsPlugin(md: any, project?: Project): void {
    ensureEnv(md);
    md.block.ruler.before('fence', 'mkdocs_content_tabs', contentTabsRule, {
        alt: ['paragraph', 'reference', 'blockquote', 'list']
    });

    md.renderer.rules['tabbed_set_open'] = () => {
        return `<div class="tabbed-set"${project?.linkedTabs ? ' data-linked' : ''}>\n`;
    };

    md.renderer.rules['tabbed_set_close'] = () => {
        return '</div>\n';
    };

    md.renderer.rules['tabbed_input'] = (tokens: any[], idx: number) => {
        const { setId, tabIndex, checked } = tokens[idx].meta;
        const checkedAttr = checked ? ' checked' : '';
        return `<input type="radio" name="tabset-${setId}" id="tab-${setId}-${tabIndex}"${checkedAttr}>\n`;
    };

    md.renderer.rules['tabbed_label_open'] = (tokens: any[], idx: number) => {
        const { setId, tabIndex } = tokens[idx].meta;
        return `<label for="tab-${setId}-${tabIndex}">`;
    };

    md.renderer.rules['tabbed_label_close'] = () => '</label>\n';

    md.renderer.rules['tabbed_content_open'] = () => {
        return '<div class="tabbed-content">\n';
    };

    md.renderer.rules['tabbed_content_close'] = () => {
        return '</div>\n';
    };

    md.renderer.rules['tabbed_block_open'] = () => {
        return '<div class="tabbed-block">\n';
    };

    md.renderer.rules['tabbed_block_close'] = () => {
        return '</div>\n';
    };
}

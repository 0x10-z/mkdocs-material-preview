/**
 * markdown-it plugin for annotations.
 *
 *   Text (1)
 *   { .annotate }
 *
 *   1.  Content of the annotation
 *
 * Markers in the comments of a code block, such as `# (1)!`, refer to the list
 * right below it. The content opens in a popover, which needs no script.
 */

import { findClose } from './block-utils';

const MARKER_RE = /\((\d+)\)/;
// Each annotation in code is one private use character while the code is highlighted, so that it can't be split
const FIRST_CODE_MARKER = 0x10F000;
const CODE_MARKER_RE = /[\u{10F000}-\u{10FFFD}]/gu;
const STRIPPED_COMMENT_RE = /(?:\/\*[ \t]*\((\d+)\)![ \t]*\*\/|<!--[ \t]*\((\d+)\)![ \t]*-->|(?:#|\/\/|--|;|%)[ \t]*\((\d+)\)!)/g;
const COMMENT_RE = /(?:#|\/\/|\/\*|<!--|--|;|%).*/g;

function renderButton(id: string, number: number): string {
    const target = `${id}-${number}`;
    return `<button type="button" class="md-annotation" popovertarget="${target}" ` +
        `style="anchor-name: --${target}" aria-label="Annotation ${number}"></button>`;
}

function isAnnotated(token: any): boolean {
    if (token.nesting !== 1) return false;
    if (token.meta?.classes?.includes('annotate')) return true;
    const classes = token.type === 'md_in_html_open'
        ? token.content.match(/\sclass=["']?([^"'>]*)/)?.[1]
        : token.attrGet('class');
    return !!classes && classes.split(/\s+/).includes('annotate');
}

function countItems(tokens: any[], listIdx: number): number {
    const { level } = tokens[listIdx];
    const close = findClose(tokens, listIdx);
    return tokens.slice(listIdx, close)
        .filter(token => token.type === 'list_item_open' && token.level === level + 1).length;
}

/** Turns the list into popovers. Items without a marker stay visible. */
function convertList(tokens: any[], listIdx: number, id: string, used: Set<number>): void {
    const { level } = tokens[listIdx];
    const close = findClose(tokens, listIdx);
    let number = 0;
    for (let i = listIdx + 1; i < close; i++) {
        if (tokens[i].level !== level + 1) continue;
        if (tokens[i].type === 'list_item_open') {
            number++;
            tokens[i].type = 'annotation_open';
            tokens[i].meta = { id: `${id}-${number}`, used: used.has(number) };
        } else if (tokens[i].type === 'list_item_close') {
            tokens[i].type = 'annotation_close';
        }
    }
    tokens[listIdx].type = 'annotation_list_open';
    tokens[close].type = 'annotation_list_close';
}

function markText(Token: any, tokens: any[], id: string, count: number): Set<number> {
    const used = new Set<number>();
    for (const block of tokens) {
        if (block.type !== 'inline') continue;
        block.children = block.children.flatMap((token: any) => {
            if (token.type !== 'text' || !MARKER_RE.test(token.content)) return [token];
            // Splitting by a pattern with one group leaves the numbers at odd positions
            return token.content.split(new RegExp(MARKER_RE, 'g')).flatMap((part: string, i: number) => {
                const number = parseInt(part, 10);
                if (i % 2 === 1 && number >= 1 && number <= count) {
                    used.add(number);
                    const marker = new Token('annotation_marker', '', 0);
                    marker.meta = { id, number };
                    return [marker];
                }
                const text = new Token('text', '', 0);
                text.content = i % 2 === 1 ? `(${part})` : part;
                return text.content ? [text] : [];
            });
        });
    }
    return used;
}

function markCode(fence: any, id: string, count: number): Set<number> {
    const used = new Set<number>();
    const mark = (match: string, value: string) => {
        const number = parseInt(value, 10);
        if (number < 1 || number > count) return match;
        used.add(number);
        return String.fromCodePoint(FIRST_CODE_MARKER + number);
    };
    fence.content = fence.content
        .replace(STRIPPED_COMMENT_RE, (match: string, a?: string, b?: string, c?: string) => mark(match, (a ?? b ?? c)!))
        .replace(COMMENT_RE, (comment: string) => comment.replace(/\((\d+)\)!?/g, mark));
    if (used.size > 0) fence.meta = { ...fence.meta, annotations: id };
    return used;
}

function annotationsRule(state: any): void {
    const { tokens } = state;
    let sets = 0;

    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        const id = `annotation-${sets}`;

        if (token.type === 'fence' && tokens[i + 1]?.type === 'ordered_list_open') {
            const used = markCode(token, id, countItems(tokens, i + 1));
            if (used.size > 0) {
                convertList(tokens, i + 1, id, used);
                sets++;
            }
            continue;
        }

        if (!isAnnotated(token)) continue;
        const close = findClose(tokens, i);
        // The list comes after the element, or inside it for list items
        const inside = token.tag === 'li';
        const list = inside
            ? tokens.findIndex((t: any, idx: number) => idx > i && idx < close &&
                t.type === 'ordered_list_open' && t.level === token.level + 1)
            : close + 1;
        if (tokens[list]?.type !== 'ordered_list_open') continue;

        const used = markText(state.Token, tokens.slice(i, inside ? list : close), id, countItems(tokens, list));
        if (used.size > 0) {
            convertList(tokens, list, id, used);
            sets++;
        }
    }
}

export function annotationsPlugin(md: any): void {
    md.core.ruler.push('mkdocs_annotations', annotationsRule);

    const { rules } = md.renderer;
    rules['annotation_marker'] = (tokens: any[], idx: number) =>
        renderButton(tokens[idx].meta.id, tokens[idx].meta.number);
    rules['annotation_list_open'] = () => '<div class="md-annotation-list">\n';
    rules['annotation_list_close'] = () => '</div>\n';
    rules['annotation_open'] = (tokens: any[], idx: number) => {
        const { id, used } = tokens[idx].meta;
        return used ? `<div popover id="${id}" class="md-annotation-body" style="position-anchor: --${id}">` : '<div>';
    };
    rules['annotation_close'] = () => '</div>\n';

    const fence = rules.fence;
    rules.fence = (tokens: any[], idx: number, ...args: any[]) => {
        const html = fence(tokens, idx, ...args);
        const id = tokens[idx].meta?.annotations;
        return id ? html.replace(CODE_MARKER_RE, (marker: string) => renderButton(id, marker.codePointAt(0)! - FIRST_CODE_MARKER)) : html;
    };
}

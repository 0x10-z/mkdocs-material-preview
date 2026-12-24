/**
 * markdown-it plugin for Material for MkDocs text formatting.
 *
 * Supports:
 *   ==highlight==   ^^underline^^   A^superscript^   H~subscript~O
 *   ++ctrl+alt+del++
 */

import { resolveKey } from './keys';

const KEYS_RE = /\+\+((?:[\w-]+|"[^"\n]+")(?:\+(?:[\w-]+|"[^"\n]+"))*)\+\+/y;

function wrapRule(marker: string, tag: string, allowSpaces: boolean) {
    const char = marker[0];
    const length = marker.length;

    return (state: any, silent: boolean): boolean => {
        const { src } = state;
        const start = state.pos;
        const contentStart = start + length;

        if (!src.startsWith(marker, start)) return false;
        if (src[start - 1] === char || src[contentStart] === char) return false;
        if (contentStart >= state.posMax || /\s/.test(src[contentStart])) return false;
        // Leave footnote references such as [^1] alone
        if (marker === '^' && src[start - 1] === '[') return false;
        if (silent) return false;

        // Skipping whole inline tokens keeps markers inside code spans and links from closing it
        state.pos = contentStart;
        let found = false;
        while (state.pos + length <= state.posMax) {
            if (!allowSpaces && /\s/.test(src[state.pos])) break;
            if (state.pos > contentStart && src.startsWith(marker, state.pos) &&
                src[state.pos + length] !== char && src[state.pos - 1] !== char &&
                !/\s/.test(src[state.pos - 1])) {
                found = true;
                break;
            }
            state.md.inline.skipToken(state);
        }

        const contentEnd = state.pos;
        if (!found || (!allowSpaces && /\s/.test(src.slice(contentStart, contentEnd)))) {
            state.pos = start;
            return false;
        }

        const oldMax = state.posMax;
        state.pos = contentStart;
        state.posMax = contentEnd;
        state.push(`${tag}_open`, tag, 1);
        state.md.inline.tokenize(state);
        state.push(`${tag}_close`, tag, -1);
        state.pos = contentEnd + length;
        state.posMax = oldMax;
        return true;
    };
}

function keysRule(state: any, silent: boolean): boolean {
    KEYS_RE.lastIndex = state.pos;
    const match = KEYS_RE.exec(state.src);
    if (!match || state.pos + match[0].length > state.posMax) return false;

    const keys = match[1].match(/"[^"]+"|[\w-]+/g)!.map(resolveKey);
    if (keys.some(key => key === null)) return false;

    if (!silent) {
        state.push('keys', '', 0).meta = { keys };
    }
    state.pos += match[0].length;
    return true;
}

export function formattingPlugin(md: any): void {
    md.inline.ruler.before('emphasis', 'mkdocs_mark', wrapRule('==', 'mark', true));
    md.inline.ruler.before('emphasis', 'mkdocs_ins', wrapRule('^^', 'ins', true));
    md.inline.ruler.before('emphasis', 'mkdocs_sup', wrapRule('^', 'sup', false));
    md.inline.ruler.before('emphasis', 'mkdocs_sub', wrapRule('~', 'sub', false));
    md.inline.ruler.before('emphasis', 'mkdocs_keys', keysRule);

    md.renderer.rules['keys'] = (tokens: any[], idx: number) => {
        const keys = tokens[idx].meta.keys.map(({ name, label }: { name: string; label: string }) => {
            const classAttr = name ? ` class="key-${name}"` : '';
            return `<kbd${classAttr}>${md.utils.escapeHtml(label)}</kbd>`;
        });
        return `<span class="keys">${keys.join('<span>+</span>')}</span>`;
    };
}

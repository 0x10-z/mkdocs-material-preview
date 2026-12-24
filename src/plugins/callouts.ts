/**
 * markdown-it plugin for callouts, which render as admonitions.
 *
 *   > [!NOTE] Optional title
 *   > Content
 *
 * A `-` or `+` after the marker makes them collapsible, closed or open.
 */

import { findClose } from './block-utils';

const MARKER_RE = /^\[!([A-Za-z][\w-]*)\]([+-]?)[ \t]*([^\n]*)(?:\n|$)/;

function calloutsRule(state: any): void {
    const { tokens } = state;
    for (let i = 0; i + 2 < tokens.length; i++) {
        if (tokens[i].type !== 'blockquote_open' || tokens[i + 1].type !== 'paragraph_open') continue;
        const inline = tokens[i + 2];
        const match = inline.content.match(MARKER_RE);
        if (!match) continue;

        const type = match[1].toLowerCase();
        const collapsible = match[2] !== '';
        const tag = collapsible ? 'summary' : 'p';
        const { level } = tokens[i];

        const close = tokens[findClose(tokens, i)];
        close.type = 'admonition_close';
        tokens[i].type = 'admonition_open';
        tokens[i].meta = { classes: [type], collapsible, expanded: match[2] === '+' };

        const titleOpen = new state.Token('admonition_title_open', tag, 1);
        titleOpen.meta = { collapsible };
        const title = new state.Token('inline', '', 0);
        title.content = match[3].trim() || type.charAt(0).toUpperCase() + type.slice(1);
        title.children = [];
        const titleClose = new state.Token('admonition_title_close', tag, -1);
        titleOpen.level = titleClose.level = level + 1;
        title.level = level + 2;

        inline.content = inline.content.slice(match[0].length);
        tokens.splice(i + 1, inline.content ? 0 : 3, titleOpen, title, titleClose);
    }
}

export function calloutsPlugin(md: any): void {
    md.core.ruler.after('block', 'mkdocs_callouts', calloutsRule);
}

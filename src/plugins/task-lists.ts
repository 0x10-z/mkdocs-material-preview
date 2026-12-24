/**
 * markdown-it plugin for task lists.
 *
 *   - [x] Done
 *   - [ ] Pending
 */

const TASK_RE = /^\[([ xX])\][ ]+/;

function taskListRule(state: any): void {
    const tokens = state.tokens;
    for (let i = 2; i < tokens.length; i++) {
        if (tokens[i].type !== 'inline' ||
            tokens[i - 1].type !== 'paragraph_open' ||
            tokens[i - 2].type !== 'list_item_open') {
            continue;
        }

        const match = tokens[i].content.match(TASK_RE);
        if (!match) continue;

        tokens[i].content = tokens[i].content.slice(match[0].length);
        tokens[i - 2].attrJoin('class', 'task-list-item');

        // The inline parser appends to children, so the checkbox stays first
        const checkbox = new state.Token('task_checkbox', 'input', 0);
        checkbox.meta = { checked: match[1] !== ' ' };
        tokens[i].children.push(checkbox);
    }
}

export function taskListsPlugin(md: any): void {
    md.core.ruler.before('inline', 'mkdocs_task_lists', taskListRule);

    md.renderer.rules['task_checkbox'] = (tokens: any[], idx: number) =>
        `<input type="checkbox" disabled${tokens[idx].meta.checked ? ' checked' : ''}> `;
}

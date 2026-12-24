import { describe, it, expect } from 'vitest';
import MarkdownIt from 'markdown-it';
import { taskListsPlugin } from '../src/plugins/task-lists';

const md = new MarkdownIt().use(taskListsPlugin);
const render = (input: string) => md.render(input);

describe('task lists plugin', () => {
    it('renders checked and unchecked items', () => {
        const html = render('- [x] a\n- [X] b\n- [ ] **c**');
        expect(html).toContain('<li class="task-list-item"><input type="checkbox" disabled checked> a</li>');
        expect(html).toContain('<li class="task-list-item"><input type="checkbox" disabled checked> b</li>');
        expect(html).toContain('<li class="task-list-item"><input type="checkbox" disabled> <strong>c</strong></li>');
    });

    it('supports loose, ordered and nested lists', () => {
        const html = render('1. [x] a\n\n2. b\n    - [ ] c');
        expect(html).toContain('<p><input type="checkbox" disabled checked> a</p>');
        expect(html).toContain('<input type="checkbox" disabled> c');
    });

    it('only applies to the start of list items', () => {
        expect(render('[x] a')).toBe('<p>[x] a</p>\n');
        expect(render('- a [x] b\n- [y] c\n- [x]d')).not.toContain('checkbox');
    });
});

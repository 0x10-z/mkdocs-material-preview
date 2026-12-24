import { describe, it, expect } from 'vitest';
import { createMd } from './helpers';

const render = (input: string) => createMd().render(input);

describe('annotations plugin', () => {
    it('links markers in text to popovers', () => {
        const html = render('Text (1) and (3)\n{ .annotate }\n\n1.  **One**\n2.  Unused');
        expect(html).toContain('popovertarget="annotation-0-1"');
        expect(html).toContain('<div popover id="annotation-0-1"');
        expect(html).toContain('<strong>One</strong>');
        expect(html).toContain('and (3)');
        expect(html).toContain('<div>Unused</div>');
    });

    it('supports nested annotations', () => {
        const html = render('A (1)\n{ .annotate }\n\n1.  B (1)\n    { .annotate }\n\n    1.  C');
        expect(html).toContain('<div popover id="annotation-0-1"');
        expect(html).toContain('<div popover id="annotation-1-1"');
    });

    it('supports admonitions and HTML elements', () => {
        const admonition = render('!!! note annotate "T (1)"\n\n    b (2)\n\n1.  a\n2.  b');
        expect(admonition.match(/<button/g)).toHaveLength(2);
        expect(render('<div class="annotate" markdown>\n\n> q (1)\n\n</div>\n\n1.  z')).toContain('<button');
    });

    it('supports comments in code, with and without the comment characters', () => {
        const html = render('```yaml\na: b # (1)!\nc: d # see (2)\n```\n\n1.  One\n2.  Two');
        expect(html).toMatch(/a: b <button[^>]*annotation-0-1/);
        expect(html).toMatch(/c: d # see <button[^>]*annotation-0-2/);
    });

    it('keeps markers whole if the highlighter colors numbers', () => {
        const highlight = (code: string) => code.replace(/\d+/g, '<span class="hljs-number">$&</span>');
        const html = createMd({ highlight }).render('```py\nf(5) # (1)!\n```\n\n1.  One');
        expect(html).toMatch(/f\(<span class="hljs-number">5<\/span>\) <button[^>]*annotation-0-1/);
    });

    it('leaves other lists and parentheses alone', () => {
        const code = render('```py\nf(1)\n```\n\n1.  Not an annotation');
        expect(code).toContain('f(1)');
        expect(code).toContain('<ol>');
        expect(render('Text (1)\n\n1.  Item')).not.toContain('<button');
    });
});

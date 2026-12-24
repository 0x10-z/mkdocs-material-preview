import { describe, it, expect } from 'vitest';
import MarkdownIt from 'markdown-it';
import { attrListPlugin } from '../src/plugins/attr-list';
import { mdInHtmlPlugin } from '../src/plugins/md-in-html';
import { admonitionPlugin } from '../src/plugins/admonition';
import { contentTabsPlugin } from '../src/plugins/content-tabs';

const plugins = (md: MarkdownIt) => md
    .use(admonitionPlugin).use(contentTabsPlugin).use(attrListPlugin).use(mdInHtmlPlugin);
const md = plugins(new MarkdownIt({ html: true }));
const render = (input: string) => md.render(input);

describe('markdown in HTML plugin', () => {
    it('renders card grids', () => {
        const html = render('<div class="grid cards" markdown>\n\n-   **A**\n\n    ---\n\n    text\n\n-   B\n\n</div>');
        expect(html).toContain('<div class="grid cards">\n<ul>');
        expect(html).toContain('<p><strong>A</strong></p>\n<hr>');
        expect(html).toContain('</ul>\n</div>');
    });

    it('does not need blank lines around the content', () => {
        expect(render('<div class="grid" markdown>\n**x**\n</div>\nafter'))
            .toBe('<div class="grid">\n<p><strong>x</strong></p>\n</div>\n<p>after</p>\n');
    });

    it('renders admonitions, tabs and cards inside a grid', () => {
        const html = render('<div class="grid" markdown>\n\n!!! tip\n    a\n\n=== "T"\n    b\n\ntext\n{ .card }\n\n</div>');
        expect(html).toContain('<div class="admonition tip">');
        expect(html).toContain('<div class="tabbed-set">');
        expect(html).toContain('<p class="card">text</p>\n</div>');
    });

    it('renders figures in span mode', () => {
        expect(render('<figure markdown="span">\n  ![a](b){ width="300" }\n  <figcaption>C</figcaption>\n</figure>'))
            .toBe('<figure>\n<img src="b" alt="a" width="300">\n<figcaption>C</figcaption></figure>\n');
    });

    it('supports nested elements and single-line elements', () => {
        const html = render('<div markdown>\n<div class="in" markdown>\n*a*\n</div>\n</div>');
        expect(html).toBe('<div>\n<div class="in">\n<p><em>a</em></p>\n</div>\n</div>\n');
        expect(render('<div markdown>*a*</div>')).toBe('<div>\n<p><em>a</em></p>\n</div>\n');
    });

    it('ignores closing tags inside code', () => {
        expect(render('<div markdown>\n```html\n</div>\n```\n*a*\n</div>')).toContain('<em>a</em></p>\n</div>');
    });

    it('works inside lists', () => {
        expect(render('- a\n\n    <div class="g" markdown>\n    *b*\n    </div>')).toContain('<div class="g">\n<p><em>b</em></p>\n</div>');
    });

    it('leaves other HTML to the default rule', () => {
        const plain = new MarkdownIt({ html: true });
        for (const input of [
            '<div class="x">\n**a**\n</div>',
            '<div markdown="0">\n**a**\n</div>',
            '<div data-markdown="1">\n**a**\n</div>',
            '<div markdown>\n**never closed**',
        ]) {
            expect(render(input)).toBe(plain.render(input));
        }
    });

    it('does nothing when HTML is disabled', () => {
        const noHtml = plugins(new MarkdownIt());
        expect(noHtml.render('<div markdown>\na\n</div>')).toContain('&lt;div markdown&gt;');
    });
});

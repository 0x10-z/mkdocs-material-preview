import { describe, it, expect } from 'vitest';
import { createMd } from './helpers';

const render = (input: string) => createMd().render(input);

describe('PyMdown blocks plugin', () => {
    it('ignores the case of the name', () => {
        expect(createMd().render('/// Note\nText\n///')).toContain('<div class="admonition note">');
    });

    it('renders admonitions', () => {
        expect(render('/// note | T\nbody\n///')).toContain('<div class="admonition note">\n<p class="admonition-title">T</p>');
        expect(render('/// admonition | T\n    type: warning\n\nx\n///')).toContain('class="admonition warning"');
        expect(render('/// tip\n    attrs: {id: a, class: "b c"}\n\nx\n///')).toContain('<div id="a" class="admonition tip b c">');
    });

    it('renders details', () => {
        const html = render('/// details | T\n    type: tip\n    open: true\n\nx\n///');
        expect(html).toContain('<details class="admonition tip" open>');
        expect(html).not.toContain('type:');
    });

    it('nests blocks with more slashes', () => {
        const html = render('//// note | A\n/// tip | B\nx\n///\n////\nafter');
        expect(html).toContain('</div>\n</div>\n<p>after</p>');
    });

    it('groups tabs', () => {
        const html = render('/// tab | A\nx\n///\n\n/// tab | B\n    select: true\n\ny\n///\n\n/// tab | C\n    new: true\n\nz\n///');
        expect(html.match(/class="tabbed-set"/g)).toHaveLength(2);
        expect(html).toContain('id="tab-0-1" checked');
    });

    it('renders html blocks, only if HTML is enabled', () => {
        const input = '/// html | div.a#b[title="x"]\n*q*\n///';
        expect(render(input)).toContain('<div class="a" id="b" title="x">\n<p><em>q</em></p>');
        expect(createMd({ html: false }).render(input)).toContain('/// html');
    });

    it('renders definitions', () => {
        expect(render('/// define\nTerm\n\n- def\n\n///')).toContain('<dt>Term</dt>\n<dd>def</dd>');
    });

    it('numbers captions by type', () => {
        const html = render('a\n/// figure-caption\nx\n///\n\nb\n/// figure-caption\ny\n///\n\nc\n/// table-caption | 7 #id.c\nz\n///\n\nd\n/// figure-caption | ^1\nw\n///');
        expect(html).toContain('<figure id="__figure-caption_2">');
        expect(html).toContain('Figure 1.</span> x');
        expect(html).toContain('<figure id="id" class="c">');
        expect(html).toContain('Table 7.</span> z');
        expect(html).toContain('Figure 2.1.</span> w');
    });

    it('places captions above', () => {
        expect(render('a\n/// caption | <\nx\n///')).toContain('<figure>\n<figcaption class="above">x</figcaption>\n<p>a</p>');
    });
});

describe('callouts plugin', () => {
    it('renders callouts as admonitions', () => {
        expect(render('> [!NOTE]\n> x')).toBe(
            '<div class="admonition note">\n<p class="admonition-title">Note</p>\n<p>x</p>\n</div>\n');
        expect(render('> [!TIP] A *b*\n>\n> x')).toContain('<p class="admonition-title">A <em>b</em></p>\n<p>x</p>');
    });

    it('renders collapsible callouts', () => {
        expect(render('> [!warning]- C\n> x')).toContain('<details class="admonition warning">');
        expect(render('> [!warning]+ C\n> x')).toContain('<details class="admonition warning" open>');
    });

    it('keeps other blockquotes', () => {
        expect(render('> x [!NOTE]')).toBe('<blockquote>\n<p>x [!NOTE]</p>\n</blockquote>\n');
    });
});

import { describe, it, expect } from 'vitest';
import MarkdownIt from 'markdown-it';
import { attrListPlugin, parseAttrs } from '../src/plugins/attr-list';

const md = new MarkdownIt().use(attrListPlugin);
const render = (input: string) => md.render(input);

describe('attribute list plugin', () => {
    it('parses classes, ids, quoted and bare values', () => {
        expect(parseAttrs('.a #b c="1 2" d=\'3\' e=4 f')).toEqual([
            ['class', 'a'], ['id', 'b'], ['c', '1 2'], ['d', '3'], ['e', '4'], ['f', 'f'],
        ]);
    });

    it('rejects text that is not an attribute list', () => {
        expect(parseAttrs('name')).toBeNull();
        expect(parseAttrs('a, .b')).toBeNull();
        expect(parseAttrs('{ x.y }')).toBeNull();
    });

    it('renders buttons', () => {
        expect(render('[Go](x.md){ .md-button .md-button--primary }'))
            .toBe('<p><a href="x.md" class="md-button md-button--primary">Go</a></p>\n');
    });

    it('sets image attributes', () => {
        expect(render('![a](b.png){ align=left width="300" }'))
            .toBe('<p><img src="b.png" alt="a" align="left" width="300"></p>\n');
    });

    it('applies to code, emphasis and images inside links', () => {
        expect(render('`a`{ .b }')).toContain('<code class="b">a</code>');
        expect(render('**a**{: title="x" }')).toContain('<strong title="x">a</strong>');
        expect(render('[![a](b){ width=1 }](c){ .d }')).toContain('<a href="c" class="d"><img src="b" alt="a" width="1"></a>');
    });

    it('applies to the outer element when elements are nested', () => {
        expect(render('[**a** *b*](c){ .d }')).toContain('<a href="c" class="d"><strong>a</strong> <em>b</em></a>');
    });

    it('applies to headings, paragraphs and table cells', () => {
        expect(render('## T { #x .y }')).toBe('<h2 id="x" class="y">T</h2>\n');
        expect(render('## T { #2-x }')).toBe('<h2 id="2-x">T</h2>\n');
        expect(render('text\n{ .card }')).toBe('<p class="card">text</p>\n');
        expect(render('| a { .q } |\n|---|\n| b |')).toContain('<th class="q">a</th>');
    });

    it('applies to tight list items', () => {
        expect(render('- a\n{ .z }\n- b')).toContain('<li class="z">a</li>');
    });

    it('wraps a fence followed by an attribute list', () => {
        expect(render('```\nx\n```\n{ .card }')).toBe('<div class="card">\n<pre><code>x\n</code></pre>\n</div>\n');
    });

    it('prints attribute lists that follow no element', () => {
        expect(render('word{ .x }')).toBe('<p>word{ .x }</p>\n');
        expect(render('`{ .x }`')).toBe('<p><code>{ .x }</code></p>\n');
    });
});

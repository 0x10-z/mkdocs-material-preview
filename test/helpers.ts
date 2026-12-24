import MarkdownIt from 'markdown-it';
import { join } from 'node:path';
import { usePlugins } from '../src/markdown';
import { Project } from '../src/project';

/** Creates an instance with all plugins, as in the preview. `npm test` builds the icons in dist/data. */
export function createMd(options: object = {}, project = new Project()): MarkdownIt {
    return usePlugins(new MarkdownIt({ html: true, ...options }), project, join(__dirname, '..', 'dist', 'data'));
}

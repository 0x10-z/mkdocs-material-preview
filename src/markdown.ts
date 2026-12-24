import { Project } from './project';
import { admonitionPlugin } from './plugins/admonition';
import { annotationsPlugin } from './plugins/annotations';
import { attrListPlugin } from './plugins/attr-list';
import { blocksPlugin } from './plugins/blocks';
import { calloutsPlugin } from './plugins/callouts';
import { captionPlugin } from './plugins/caption';
import { codeEnhancementsPlugin } from './plugins/code-enhancements';
import { contentTabsPlugin } from './plugins/content-tabs';
import { criticPlugin } from './plugins/critic';
import { definitionsPlugin } from './plugins/definitions';
import { footnotesPlugin } from './plugins/footnotes';
import { formattingPlugin } from './plugins/formatting';
import { iconsPlugin } from './plugins/icons';
import { mdInHtmlPlugin } from './plugins/md-in-html';
import { smartTextPlugin } from './plugins/smart-text';
import { snippetsPlugin } from './plugins/snippets';
import { taskListsPlugin } from './plugins/task-lists';

/** Adds all plugins. Those that read the finished document go last, in the order they must run. */
export function usePlugins(md: any, project: Project, dataDir: string): any {
    return md
        .use(admonitionPlugin)
        .use(contentTabsPlugin, project)
        .use(codeEnhancementsPlugin)
        .use(captionPlugin)
        .use(blocksPlugin, project)
        .use(attrListPlugin)
        .use(mdInHtmlPlugin)
        .use(formattingPlugin)
        .use(criticPlugin)
        .use(taskListsPlugin)
        .use(calloutsPlugin)
        .use(iconsPlugin, dataDir)
        .use(snippetsPlugin, project)
        .use(smartTextPlugin, project)
        .use(definitionsPlugin)
        .use(annotationsPlugin)
        .use(footnotesPlugin);
}

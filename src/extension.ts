import * as vscode from 'vscode';
import { admonitionPlugin } from './plugins/admonition';
import { contentTabsPlugin } from './plugins/content-tabs';
import { codeEnhancementsPlugin } from './plugins/code-enhancements';
import { captionPlugin } from './plugins/caption';
import { attrListPlugin } from './plugins/attr-list';
import { mdInHtmlPlugin } from './plugins/md-in-html';
import { formattingPlugin } from './plugins/formatting';
import { taskListsPlugin } from './plugins/task-lists';

export function activate(_context: vscode.ExtensionContext) {
    return {
        extendMarkdownIt(md: any) {
            return md
                .use(admonitionPlugin)
                .use(contentTabsPlugin)
                .use(codeEnhancementsPlugin)
                .use(captionPlugin)
                .use(attrListPlugin)
                .use(mdInHtmlPlugin)
                .use(formattingPlugin)
                .use(taskListsPlugin);
        }
    };
}

export function deactivate() {}

import * as path from 'path';
import * as vscode from 'vscode';
import { usePlugins } from './markdown';
import { Project } from './project';

const CONFIG_FILES = '**/{mkdocs.yml,mkdocs.yaml,zensical.toml}';

async function loadProject(): Promise<Project> {
    const project = new Project();
    const configs = await vscode.workspace.findFiles(CONFIG_FILES, '**/{node_modules,.venv,venv,site}/**', 20);
    for (const uri of configs.filter(config => config.scheme === 'file')) {
        const content = Buffer.from(await vscode.workspace.fs.readFile(uri)).toString('utf8');
        project.addConfig(content, path.dirname(uri.fsPath));
    }
    for (const folder of vscode.workspace.workspaceFolders ?? []) {
        if (folder.uri.scheme === 'file') project.snippetRoots.push(folder.uri.fsPath);
    }
    return project;
}

export async function activate(context: vscode.ExtensionContext) {
    let project = await loadProject();

    const reload = async (reloadConfig: boolean) => {
        if (reloadConfig) project = await loadProject();
        // Clears the documents cached by the preview and calls extendMarkdownIt again
        await vscode.commands.executeCommand('markdown.api.reloadPlugins');
    };
    context.subscriptions.push(
        vscode.workspace.onDidChangeWorkspaceFolders(() => reload(true)),
        vscode.workspace.onDidSaveTextDocument(document => {
            const { fsPath } = document.uri;
            const isConfig = /^(mkdocs\.ya?ml|zensical\.toml)$/.test(path.basename(fsPath));
            if (isConfig || project.included.has(fsPath)) return reload(isConfig);
        }),
    );

    return {
        extendMarkdownIt(md: any) {
            return usePlugins(md, project, path.join(context.extensionPath, 'dist', 'data'));
        }
    };
}

export function deactivate() {}

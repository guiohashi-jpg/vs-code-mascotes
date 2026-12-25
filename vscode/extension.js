const vscode = require('vscode');

function nonce() {
  let t = '';
  const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) t += c.charAt(Math.floor(Math.random() * c.length));
  return t;
}

class CatsView {
  constructor(uri) { this.uri = uri; this.view = undefined; }
  resolveWebviewView(view) {
    this.view = view;
    const media = vscode.Uri.joinPath(this.uri, 'media');
    view.webview.options = { enableScripts: true, localResourceRoots: [media] };
    const base = view.webview.asWebviewUri(vscode.Uri.joinPath(media, 'gatos'));
    const sprites = view.webview.asWebviewUri(vscode.Uri.joinPath(media, 'gatos', 'quadros.js'));
    const script = view.webview.asWebviewUri(vscode.Uri.joinPath(media, 'cats.js'));
    const n = nonce();
    view.webview.html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src ${view.webview.cspSource}; script-src 'nonce-${n}' ${view.webview.cspSource};">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>html,body{margin:0;padding:0;height:100%;overflow:hidden;color:var(--vscode-foreground)}canvas{display:block;width:100%;height:100%;cursor:pointer}</style>
</head><body><canvas id="c" data-base="${base}"></canvas><script nonce="${n}" src="${sprites}"></script><script nonce="${n}" src="${script}"></script></body></html>`;
  }
  send(type) { if (this.view) this.view.webview.postMessage({ type }); }
}

function activate(context) {
  const provider = new CatsView(context.extensionUri);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('cookieMillie.view', provider, { webviewOptions: { retainContextWhenHidden: true } }),
    vscode.commands.registerCommand('cookieMillie.pet', () => provider.send('pet')),
    vscode.commands.registerCommand('cookieMillie.ball', () => provider.send('ball')),
    vscode.commands.registerCommand('cookieMillie.show', () => vscode.commands.executeCommand('cookieMillie.view.focus'))
  );
  // na primeira vez, abre o painel sozinho pra mostrar os gatinhos
  if (!context.globalState.get('cookieMillie.shown')) {
    context.globalState.update('cookieMillie.shown', true);
    vscode.commands.executeCommand('cookieMillie.view.focus');
  }
}

function deactivate() {}

module.exports = { activate, deactivate };

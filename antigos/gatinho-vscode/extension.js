const vscode = require('vscode');

function nonce() {
  let t = '';
  const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) t += c.charAt(Math.floor(Math.random() * c.length));
  return t;
}

class GatinhoView {
  constructor(uri) { this.uri = uri; this.view = undefined; }
  resolveWebviewView(view) {
    this.view = view;
    const media = vscode.Uri.joinPath(this.uri, 'media');
    view.webview.options = { enableScripts: true, localResourceRoots: [media] };
    const script = view.webview.asWebviewUri(vscode.Uri.joinPath(media, 'cat.js'));
    const n = nonce();
    view.webview.html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${n}' ${view.webview.cspSource};">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>html,body{margin:0;padding:0;height:100%;overflow:hidden;color:var(--vscode-foreground)}canvas{display:block;width:100%;height:100%;cursor:pointer}</style>
</head><body><canvas id="c"></canvas><script nonce="${n}" src="${script}"></script></body></html>`;
  }
  pet() { if (this.view) this.view.webview.postMessage({ type: 'pet' }); }
}

function activate(context) {
  const provider = new GatinhoView(context.extensionUri);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('gatinho.view', provider, { webviewOptions: { retainContextWhenHidden: true } }),
    vscode.commands.registerCommand('gatinho.pet', () => provider.pet())
  );
}

function deactivate() {}

module.exports = { activate, deactivate };

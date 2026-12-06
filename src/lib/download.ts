import { isNativeApp, postNative } from '../native/bridge';

/** Baixa um texto como arquivo (JSON de backup). */
export function downloadText(filename: string, text: string, mime = 'application/json'): void {
  // No app de iPhone a WebView não baixa blob: o app abre a folha de compartilhar com o arquivo.
  if (isNativeApp()) {
    postNative({ type: 'file', filename, mime, text });
    return;
  }
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Força a versão mais nova: remove o service worker e os caches do app, renova o index.html no cache HTTP
 * e recarrega. Os dados (IndexedDB: plano, diário, chave, chat) não são tocados.
 */
export async function forceUpdate(): Promise<void> {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
  } catch {
    /* segue mesmo assim */
  }
  try {
    const keys = (await globalThis.caches?.keys?.()) ?? [];
    await Promise.all(keys.map((k) => caches.delete(k)));
  } catch {
    /* segue mesmo assim */
  }
  try {
    await fetch(location.pathname, { cache: 'reload' });
  } catch {
    /* offline: o recarregamento abaixo mostra o erro do navegador */
  }
  location.reload();
}

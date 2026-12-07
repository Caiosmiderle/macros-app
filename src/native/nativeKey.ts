import { isNativeApp, postNative } from './bridge';

/**
 * Dentro do app de iPhone (C.A.I.), o chat usa a chave da Anthropic que já está no CRUNNING
 * (Keychain do iPhone): nada de colar de novo. A chave fica só na memória desta página; não vai
 * para o banco local nem para o backup. Uma chave colada aqui continua tendo preferência.
 */
let cached: string | null | undefined;
let waiters: ((key: string | null) => void)[] = [];

const PLAUSIBLE = /^sk-ant-[A-Za-z0-9_-]{20,}$/;

function receive(raw: unknown): void {
  const key = typeof raw === 'string' && PLAUSIBLE.test(raw.trim()) ? raw.trim() : null;
  cached = key;
  const list = waiters;
  waiters = [];
  list.forEach((w) => w(key));
}

if (typeof window !== 'undefined' && isNativeApp()) {
  (window as unknown as { imacrosReceiveKey?: (k: unknown) => void }).imacrosReceiveKey = receive;
}

export function nativeApiKey(timeoutMs = 1500): Promise<string | null> {
  if (!isNativeApp()) return Promise.resolve(null);
  if (cached !== undefined) return Promise.resolve(cached);
  return new Promise((resolve) => {
    let done = false;
    const finish = (key: string | null) => {
      if (done) return;
      done = true;
      resolve(key);
    };
    waiters.push(finish);
    postNative({ type: 'requestKey' });
    // App sem esta ponte (versão antiga): não pergunta de novo nesta abertura.
    window.setTimeout(() => {
      if (!done && cached === undefined) cached = null;
      finish(null);
    }, timeoutMs);
  });
}

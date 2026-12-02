import { useEffect, useRef, useState } from 'react';
import { Notice } from '../../ui';

interface Props {
  onCode: (code: string) => void;
}

type BarcodeDetectorLike = { detect(src: CanvasImageSource): Promise<{ rawValue: string }[]> };
type BarcodeDetectorCtor = new (o: { formats: string[] }) => BarcodeDetectorLike;

/**
 * Câmera para ler EAN/UPC. Usa BarcodeDetector quando o navegador tem (Chrome/Android) e, senão, um decodificador em JS
 * carregado só agora (iPhone/Safari). A câmera só liga quando este componente é montado (o usuário tocou em "Abrir câmera").
 */
export function Scanner({ onCode }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    let reader: { reset(): void } | null = null;
    const found = (code: string) => {
      if (!alive) return;
      alive = false;
      onCode(code);
    };

    async function start() {
      const el = video.current;
      if (!el) return;
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Este aparelho não deixa o navegador usar a câmera. Digite o código abaixo.');
        return;
      }
      try {
        const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
        if (Detector) {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
          if (!alive) return;
          el.srcObject = stream;
          await el.play();
          setReady(true);
          const det = new Detector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
          timer = window.setInterval(async () => {
            try {
              const r = await det.detect(el);
              if (r[0]?.rawValue) found(r[0].rawValue);
            } catch {
              /* quadro sem código */
            }
          }, 250);
        } else {
          const z = await import('@zxing/library');
          if (!alive) return;
          const hints = new Map();
          hints.set(z.DecodeHintType.POSSIBLE_FORMATS, [z.BarcodeFormat.EAN_13, z.BarcodeFormat.EAN_8, z.BarcodeFormat.UPC_A, z.BarcodeFormat.UPC_E]);
          const r = new z.BrowserMultiFormatReader(hints);
          reader = r;
          setReady(true);
          await r.decodeFromVideoDevice(undefined as unknown as string, el, (result) => {
            if (result) found(result.getText());
          });
        }
      } catch (e) {
        const name = (e as { name?: string })?.name;
        setError(name === 'NotAllowedError' ? 'A permissão da câmera foi negada. Libere nas configurações do navegador ou digite o código abaixo.' : 'Não consegui abrir a câmera. Digite o código abaixo.');
      }
    }
    void start();

    return () => {
      alive = false;
      window.clearInterval(timer);
      reader?.reset();
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="stack stack--tight">
      {error ? (
        <Notice tone="warn">{error}</Notice>
      ) : (
        <div className="scanner">
          <video ref={video} className="scanner__video" playsInline muted aria-label="Câmera para ler o código de barras" />
          <div className="scanner__frame" aria-hidden="true" />
        </div>
      )}
      {!error && <p className="muted">{ready ? 'Aponte para o código de barras da embalagem.' : 'Abrindo a câmera…'}</p>}
    </div>
  );
}

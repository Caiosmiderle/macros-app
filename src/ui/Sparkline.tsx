import { linePath, paddedDomain, scaleLinear } from '../domain/chartMath';

interface Props {
  /** Um valor por ponto; null = sem dado (quebra a linha). */
  values: (number | null)[];
  /** Linha de referência (ex.: meta). */
  reference?: number;
  ariaLabel: string;
  width?: number;
  height?: number;
}

/** Miniatura de tendência em SVG próprio. Informativa: o número exato sempre aparece em texto ao lado. */
export function Sparkline({ values, reference: refLine, ariaLabel, width = 160, height = 40 }: Props) {
  const nums = values.filter((v): v is number => v != null);
  if (nums.length < 2) return null;
  const pad = 4;
  const dom = paddedDomain(refLine != null ? [...nums, refLine] : nums, 0.1, 1);
  const x = scaleLinear([0, values.length - 1], [pad, width - pad]);
  const y = scaleLinear(dom, [height - pad, pad]);
  const pts = values.map((v, i) => ({ x: x(i), y: v == null ? null : y(v) }));
  const last = [...pts].reverse().find((p) => p.y != null);
  return (
    <svg className="spark" viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img" aria-label={ariaLabel} preserveAspectRatio="none">
      {refLine != null && <line className="spark__ref" x1={pad} x2={width - pad} y1={y(refLine)} y2={y(refLine)} />}
      <path className="spark__line" d={linePath(pts)} fill="none" vectorEffect="non-scaling-stroke" />
      {last && <circle className="spark__dot" cx={last.x} cy={last.y as number} r={3} />}
    </svg>
  );
}

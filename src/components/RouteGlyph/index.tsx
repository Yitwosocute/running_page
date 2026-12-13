import { memo } from 'react';
import { routePoints } from '@/utils/utils';
import type { Activity } from '@/utils/utils';

const MAX_POINTS = 80;

// The run's own route drawn as a small line: the signature of this page.
// Points are only thinned for drawing; the map keeps the full route.
const glyphPath = (run: Activity, size: number, inset: number) => {
  const points = routePoints(run);
  if (points.length < 2) return null;
  const step = Math.max(1, Math.ceil(points.length / MAX_POINTS));
  const picked = points.filter(
    (_, index) => index % step === 0 || index === points.length - 1
  );
  const midLat =
    (picked.reduce((sum, [, lat]) => sum + lat, 0) / picked.length) *
    (Math.PI / 180);
  const xs = picked.map(([lon]) => lon * Math.cos(midLat));
  const ys = picked.map(([, lat]) => -lat);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const span = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY);
  if (!span) return null;
  const scale = (size - 2 * inset) / span;
  const offsetX = (size - (Math.max(...xs) - minX) * scale) / 2;
  const offsetY = (size - (Math.max(...ys) - minY) * scale) / 2;
  return picked
    .map(
      (_, index) =>
        `${index ? 'L' : 'M'}${((xs[index] - minX) * scale + offsetX).toFixed(1)} ${((ys[index] - minY) * scale + offsetY).toFixed(1)}`
    )
    .join('');
};

const RouteGlyph = ({
  run,
  size = 20,
  active = false,
}: {
  run: Activity;
  size?: number;
  active?: boolean;
}) => {
  const path = glyphPath(run, size, size > 24 ? 3 : 1.5);
  const color = active ? '#e0ed5e' : '#85858b';
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      className="shrink-0"
    >
      {path ? (
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth={size > 24 ? 1.5 : 1.25}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <circle cx={size / 2} cy={size / 2} r={1.5} fill={color} />
      )}
    </svg>
  );
};

export default memo(RouteGlyph);

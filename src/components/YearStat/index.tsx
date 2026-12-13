import { lazy, Suspense, useMemo } from 'react';
import type { ReactNode } from 'react';
import { yearStats } from '@assets/index';
import type { summarizeRuns } from '@/utils/yearbook';
import { loadSvgComponent } from '@/utils/svgUtils';

export const YearSVGPreview = ({ year }: { year: string }) => {
  const YearSVG = useMemo(
    () => lazy(() => loadSvgComponent(yearStats, `./year_${year}.svg`)),
    [year]
  );
  return (
    <Suspense fallback={<p className="p-3 text-sm text-fg2">加载中</p>}>
      <YearSVG className="h-auto w-full max-w-md" />
    </Suspense>
  );
};

export const yearLabel = (year: string) =>
  year === 'Total' ? '全部' : `${year} 年`;

const Figure = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <dt className="text-xs text-fg3">{label}</dt>
    <dd className="mt-1 font-mono text-base text-fg">{children}</dd>
  </div>
);

// The one large figure on the page, with a quiet grid of supporting figures.
const YearStat = ({
  year,
  stats,
}: {
  year: string;
  stats: ReturnType<typeof summarizeRuns>;
}) => (
  <section aria-labelledby="distance-heading" className="pb-6">
    <h2 id="distance-heading" className="text-sm text-fg2">
      {year === 'Total' ? '历史累计' : `${yearLabel(year)}累计`}
    </h2>
    <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
      <span
        className="font-mono text-6xl font-normal tabular-nums tracking-tight text-fg"
        data-year-distance
      >
        {stats.km}
      </span>
      <span className="text-base text-fg2">公里</span>
    </div>
    <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4">
      <Figure label="次数">{stats.count}</Figure>
      <Figure label="平均配速">{stats.pace}</Figure>
      <Figure label="平均心率">
        {stats.avgHeartRate ?? '—'}
        <span className="ml-2 font-sans text-xs text-fg3">
          基于 {stats.heartRateCount} 次
        </span>
      </Figure>
      <Figure label="最长连续">
        {stats.streak}
        <span className="ml-1 font-sans text-xs text-fg3">天</span>
      </Figure>
    </dl>
  </section>
);

export default YearStat;

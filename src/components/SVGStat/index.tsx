import { lazy, Suspense } from 'react';
import type { MouseEvent } from 'react';
import { totalStat } from '@assets/index';
import { loadSvgComponent } from '@/utils/svgUtils';
import { yearLabel, YearSVGPreview } from '@/components/YearStat';

const GithubSvg = lazy(() => loadSvgComponent(totalStat, './github.svg'));
const GridSvg = lazy(() => loadSvgComponent(totalStat, './grid.svg'));

const SVGStat = ({
  year,
  onLocate,
}: {
  year: string;
  onLocate: (_runId: number | undefined, _date: string | undefined) => void;
}) => {
  const locate = (event: MouseEvent<HTMLElement>) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const shape = target.closest('path');
    if (!shape?.closest('svg')) return;
    const id = Number(shape.querySelector('desc')?.textContent);
    if (id) {
      onLocate(id, undefined);
      return;
    }
    const parts = shape
      .querySelector('title')
      ?.textContent?.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (parts) {
      const [, yyyy, mm, dd] = parts;
      onLocate(
        undefined,
        `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`
      );
    }
  };

  return (
    <section aria-labelledby="posters-heading" onClick={locate}>
      <h2 id="posters-heading" className="mb-2 text-base font-medium">
        {yearLabel(year)}跑步海报
      </h2>
      {year === 'Total' ? (
        <Suspense
          fallback={<div className="py-8 text-sm text-fg2">加载中</div>}
        >
          <GithubSvg className="h-auto w-full" />
          <GridSvg className="mt-6 h-auto w-full" />
        </Suspense>
      ) : (
        <YearSVGPreview year={year} />
      )}
    </section>
  );
};

export default SVGStat;

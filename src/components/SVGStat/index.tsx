import { lazy, Suspense } from 'react';
import { totalStat } from '@assets/index';
import { loadSvgComponent } from '@/utils/svgUtils';

// Lazy load both github.svg and grid.svg
const GithubSvg = lazy(() => loadSvgComponent(totalStat, './github.svg'));

const GridSvg = lazy(() => loadSvgComponent(totalStat, './grid.svg'));

const SVGStat = () => (
  <div id="svgStat">
    <Suspense
      fallback={<div className="py-8 text-center text-sm text-fg3">加载中</div>}
    >
      <GithubSvg className="mt-6 h-auto w-full" />
      <GridSvg className="mt-6 h-auto w-full" />
    </Suspense>
  </div>
);

export default SVGStat;

import { useMemo, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import Layout from '@/components/Layout';
import LocationStat from '@/components/LocationStat';
import RunMap from '@/components/RunMap';
import RunTable from '@/components/RunTable';
import RunDetails, { heartRateLabel } from '@/components/RunTable/RunDetails';
import SVGStat from '@/components/SVGStat';
import YearStat, { yearLabel } from '@/components/YearStat';
import YearsStat from '@/components/YearsStat';
import useActivities from '@/hooks/useActivities';
import useSiteMetadata from '@/hooks/useSiteMetadata';
import RouteGlyph from '@/components/RouteGlyph';
import WeeklyChart from '@/components/WeeklyChart';
import {
  formatPace,
  geoJsonForRuns,
  scrollToMap,
  titleForRun,
} from '@/utils/utils';
import {
  selectRuns,
  sortRuns,
  summarizeRuns,
  weeklySeries,
} from '@/utils/yearbook';
import type { RunFilter, RunSort, SortKey } from '@/utils/yearbook';

const views = [
  { id: 'overview', label: '概览' },
  { id: 'map', label: '地图' },
  { id: 'records', label: '明细' },
  { id: 'posters', label: '海报' },
] as const;

const newestFirst: RunSort = { key: 'Date', direction: 'descending' };
const control =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-3 text-sm hover:bg-raised';

type Selection = { runId: number } | { date: string } | null;

const Index = () => {
  const { activities, years, thisYear } = useActivities();
  const { siteTitle } = useSiteMetadata();
  const [filter, setFilter] = useState<RunFilter>({ year: thisYear });
  const [sort, setSort] = useState<RunSort>(newestFirst);
  const [selection, setSelection] = useState<Selection>(null);
  const [view, setView] = useState<(typeof views)[number]['id']>('overview');
  const selectedRunId =
    selection && 'runId' in selection ? selection.runId : null;
  const selectedDate = selection && 'date' in selection ? selection.date : null;

  const scope = useMemo(
    () => selectRuns(activities, filter),
    [activities, filter]
  );
  const chronological = useMemo(() => sortRuns(scope, newestFirst), [scope]);
  const sortedRuns = useMemo(() => sortRuns(scope, sort), [scope, sort]);
  const selectedRun = useMemo(
    () => scope.find((run) => run.run_id === selectedRunId),
    [scope, selectedRunId]
  );
  const dateRuns = useMemo(
    () =>
      selectedDate
        ? chronological.filter((run) =>
            run.start_date_local.startsWith(selectedDate)
          )
        : null,
    [chronological, selectedDate]
  );
  const geoData = useMemo(
    () =>
      geoJsonForRuns(selectedRun ? [selectedRun] : dateRuns ?? chronological),
    [selectedRun, dateRuns, chronological]
  );
  const mapTitle = useMemo(
    () =>
      selectedDate ??
      (filter.group
        ? `${yearLabel(filter.year)} · ${filter.group.value}`
        : yearLabel(filter.year)),
    [filter, selectedDate]
  );
  const stats = useMemo(() => summarizeRuns(scope), [scope]);
  const weeks = useMemo(
    () => weeklySeries(scope, filter.year),
    [scope, filter.year]
  );
  const latest = chronological[0];

  const updateFilter = (next: RunFilter) => {
    setFilter(next);
    setSelection(null);
  };

  const updateSort = (key: SortKey) => {
    setSort((previous) => ({
      key,
      direction:
        previous.key === key
          ? previous.direction === 'ascending'
            ? 'descending'
            : 'ascending'
          : key === 'Pace'
            ? 'ascending'
            : 'descending',
    }));
  };

  const showMap = () => {
    if (view === 'records') setView('overview');
    window.requestAnimationFrame(scrollToMap);
  };

  const locateFromPoster = (
    runId: number | undefined,
    date: string | undefined
  ) => {
    if (runId === undefined && date === undefined) return;
    const yearRuns = selectRuns(activities, { year: filter.year });
    if (runId !== undefined) {
      const run = yearRuns.find((item) => item.run_id === runId);
      if (!run) return;
      if (!scope.includes(run)) setFilter({ year: filter.year });
      setSelection({ runId });
    } else if (date !== undefined) {
      const matches = yearRuns.filter((run) =>
        run.start_date_local.startsWith(date)
      );
      if (!matches.length) return;
      if (matches.some((run) => !scope.includes(run)))
        setFilter({ year: filter.year });
      setSelection({ date });
    }
    setView('map');
    window.requestAnimationFrame(scrollToMap);
  };

  const overview = view === 'overview';
  const showMapPanel = overview || view === 'map';
  const showRecords = overview || view === 'records';

  return (
    <Layout>
      <main
        className={`flex w-full min-w-0 flex-col gap-6 lg:grid lg:items-start ${showMapPanel ? 'lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-10' : ''}`}
      >
        <aside className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
          <div className="order-1">
            <h1 className="mb-3 text-2xl font-medium">{siteTitle}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <select
                aria-label="时间范围"
                value={filter.year}
                className="min-h-11 rounded-lg border border-line bg-card px-2 text-sm text-fg"
                onChange={(event) => updateFilter({ year: event.target.value })}
              >
                {[...years, 'Total'].map((year) => (
                  <option key={year} value={year}>
                    {yearLabel(year)}
                  </option>
                ))}
              </select>
              <nav className="flex flex-wrap gap-0.5" aria-label="展示方式">
                {views.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    className={`${control} transition-colors ${view === id ? 'bg-raised text-fg' : 'text-fg2 hover:text-fg'}`}
                    aria-pressed={view === id}
                    onClick={() => setView(id)}
                  >
                    {label}
                  </button>
                ))}
              </nav>
            </div>
            {filter.group && (
              <button
                type="button"
                className={`${control} mt-2 bg-raised text-fg`}
                onClick={() => updateFilter({ year: filter.year })}
              >
                {filter.group.value} · 清除筛选
              </button>
            )}
          </div>
          <div
            className={`${overview ? '' : 'hidden'} order-2 divide-y divide-line`}
          >
            <YearStat year={filter.year} stats={stats} />
            <section aria-labelledby="latest-heading" className="py-6">
              <h2 id="latest-heading" className="text-sm text-fg2">
                最近一次跑步
              </h2>
              {latest ? (
                <>
                  <div className="mt-3 flex items-center gap-3">
                    <RouteGlyph run={latest} size={40} active />
                    <div className="min-w-0">
                      <p className="text-base text-fg">{titleForRun(latest)}</p>
                      <time
                        className="font-mono text-xs text-fg3"
                        dateTime={latest.start_date_local.slice(0, 10)}
                      >
                        {latest.start_date_local.slice(0, 16)}
                      </time>
                    </div>
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-4">
                    <div>
                      <dt className="text-xs text-fg3">距离</dt>
                      <dd className="mt-1 font-mono text-base">
                        {(latest.distance / 1000).toFixed(2)}
                        <span className="ml-1 font-sans text-xs text-fg3">
                          公里
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-fg3">配速</dt>
                      <dd className="mt-1 font-mono text-base">
                        {latest.average_speed
                          ? formatPace(latest.average_speed)
                          : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-fg3">心率</dt>
                      <dd className="mt-1 font-mono text-base">
                        {heartRateLabel(latest)}
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <p className="mt-3 text-sm text-fg2">这个范围没有跑步记录</p>
              )}
            </section>
            <WeeklyChart weeks={weeks} total={filter.year === 'Total'} />
          </div>
          <div className={`${overview ? '' : 'hidden'} order-4`}>
            <YearsStat year={filter.year} />
          </div>
          <div className={`${showMapPanel ? '' : 'hidden'} order-4`}>
            <LocationStat
              group={filter.group}
              onSelect={(group) =>
                updateFilter({
                  year: filter.year,
                  group:
                    filter.group?.kind === group.kind &&
                    filter.group.value === group.value
                      ? undefined
                      : group,
                })
              }
            />
          </div>
        </aside>
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
          <section
            id="run-map"
            className={`${showMapPanel ? '' : 'hidden'} order-3 scroll-mt-3 lg:sticky lg:top-3 lg:z-10 lg:bg-page`}
            aria-labelledby="map-heading"
          >
            <div className="overflow-hidden rounded-2xl border border-line bg-card [--map-height:260px] lg:[--map-height:clamp(280px,56vh,550px)]">
              <RunMap geoData={geoData} visible={showMapPanel} />
              <div className="space-y-1 px-4 py-3" aria-live="polite">
                <h2 id="map-heading" className="text-sm text-fg2">
                  跑步地图 · {mapTitle}
                </h2>
                <p className="text-sm" data-map-selection>
                  {selectedRun ? (
                    <>
                      <time className="font-mono">
                        {selectedRun.start_date_local.slice(0, 10)}
                      </time>
                      {selectedRun.summary_polyline
                        ? ' · 已选跑步'
                        : ' · 无 GPS 轨迹'}
                    </>
                  ) : (
                    `${(dateRuns ?? scope).length} 次跑步`
                  )}
                </p>
                {selectedRun && (
                  <div className="hidden pt-2 lg:block">
                    <RunDetails run={selectedRun} />
                  </div>
                )}
              </div>
            </div>
          </section>
          {showRecords && (
            <div className="order-5">
              <RunTable
                runs={sortedRuns}
                selectedRunId={selectedRunId}
                inlineDetails={view === 'records'}
                sort={sort}
                onSort={updateSort}
                onSelect={(runId) =>
                  setSelection(selectedRunId === runId ? null : { runId })
                }
                onShowMap={showMap}
              />
            </div>
          )}
          {view === 'posters' && (
            <div className="order-5">
              <SVGStat year={filter.year} onLocate={locateFromPoster} />
            </div>
          )}
        </div>
      </main>
      <Analytics />
    </Layout>
  );
};

export default Index;

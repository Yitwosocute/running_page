import { lazy, Suspense, useMemo } from 'react';
import Stat from '@/components/Stat';
import useActivities from '@/hooks/useActivities';
import { formatPace, Activity } from '@/utils/utils';
import useHover from '@/hooks/useHover';
import { yearStats } from '@assets/index';
import { loadSvgComponent } from '@/utils/svgUtils';

export const YearSVGPreview = ({ year }: { year: string }) => {
  const YearSVG = useMemo(
    () => lazy(() => loadSvgComponent(yearStats, `./year_${year}.svg`)),
    [year]
  );
  return (
    <Suspense fallback={null}>
      <YearSVG className="mt-6 h-auto w-2/3 border-0 p-0" />
    </Suspense>
  );
};

export const yearLabel = (year: string) => (year === 'Total' ? '全部' : year);

export const summarizeYear = (activities: Activity[], year: string) => {
  const runs =
    year === 'Total'
      ? activities
      : activities.filter((run) => run.start_date_local.slice(0, 4) === year);
  let sumDistance = 0;
  let streak = 0;
  let heartRate = 0;
  let heartRateCount = 0;
  let totalMetersAvail = 0;
  let totalSecondsAvail = 0;
  runs.forEach((run) => {
    sumDistance += run.distance || 0;
    if (run.average_speed) {
      totalMetersAvail += run.distance || 0;
      totalSecondsAvail += (run.distance || 0) / run.average_speed;
    }
    if (run.average_heartrate) {
      heartRate += run.average_heartrate;
      heartRateCount++;
    }
    if (run.streak) {
      streak = Math.max(streak, run.streak);
    }
  });
  return {
    count: runs.length,
    km: (sumDistance / 1000.0).toLocaleString('en-US', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }),
    pace: formatPace(totalMetersAvail / totalSecondsAvail),
    streak,
    avgHeartRate: heartRateCount
      ? (heartRate / heartRateCount).toFixed(0)
      : null,
  };
};

interface IYearStatProps {
  year: string;
  onClick: (_year: string) => void;
}

// The selected year: one large distance figure and a row of smaller figures.
const YearStat = ({ year, onClick }: IYearStatProps) => {
  const { activities } = useActivities();
  const [hovered, eventHandlers] = useHover();
  const s = useMemo(() => summarizeYear(activities, year), [activities, year]);

  return (
    <section
      className="cursor-pointer"
      onClick={() => onClick(year)}
      {...eventHandlers}
    >
      <div className="text-sm text-fg2">{yearLabel(year)}</div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-mono text-5xl font-medium tabular-nums tracking-tight text-fg">
          {s.km}
        </span>
        <span className="text-sm text-fg2">公里</span>
      </div>
      <div
        className={`mt-6 grid gap-4 ${s.avgHeartRate ? 'grid-cols-4' : 'grid-cols-3'}`}
      >
        <Stat value={s.count} description="次数" />
        <Stat value={s.pace} description="平均配速" />
        {s.avgHeartRate && <Stat value={s.avgHeartRate} description="平均心率" />}
        <Stat value={s.streak} description="最长连续天数" />
      </div>
      {year !== 'Total' && hovered && <YearSVGPreview year={year} />}
    </section>
  );
};

export default YearStat;

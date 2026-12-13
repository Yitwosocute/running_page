import type { WeekBar } from '@/utils/yearbook';

const km = (meters: number) => (meters / 1000).toFixed(1);

// Weekly distance for the selected range. Neutral bars; only the current
// week carries the accent. Month ticks sit under the first week of a month.
const WeeklyChart = ({ weeks, total }: { weeks: WeekBar[]; total: boolean }) => {
  const max = Math.max(...weeks.map((week) => week.meters), 1);
  const current = weeks.find((week) => week.current);
  const best = weeks.reduce<WeekBar | undefined>(
    (top, week) => (!top || week.meters > top.meters ? week : top),
    undefined
  );
  const tickEvery = weeks.length > 30 ? 3 : 1;
  let lastMonth = '';
  const ticks = weeks.map((week) => {
    const month = week.start.slice(5, 7);
    if (month === lastMonth) return '';
    lastMonth = month;
    return Number(month) % tickEvery === 1 % tickEvery ? `${Number(month)}月` : '';
  });

  return (
    <section aria-labelledby="weekly-heading" className="py-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="weekly-heading" className="text-sm text-fg2">
          每周跑量{total ? ' · 近 52 周' : ''}
        </h2>
        <p className="text-xs text-fg3">
          {current ? (
            <>
              本周 <span className="font-mono text-fg">{km(current.meters)}</span> 公里
            </>
          ) : best && best.meters > 0 ? (
            <>
              最多一周 <span className="font-mono text-fg">{km(best.meters)}</span> 公里
            </>
          ) : null}
        </p>
      </div>
      <div
        className="mt-4 flex h-16 items-end gap-px sm:gap-0.5"
        role="img"
        aria-label={`每周跑量，共 ${weeks.length} 周，最多一周 ${best ? km(best.meters) : '0.0'} 公里`}
      >
        {weeks.map((week) => (
          <div
            key={week.start}
            title={`${week.start} 起一周 · ${km(week.meters)} 公里`}
            className={`min-w-0 flex-1 rounded-t-sm ${week.current ? 'bg-volt' : week.meters ? 'bg-[#4a4a4f]' : 'bg-[#26262a]'}`}
            style={{
              height: week.meters ? `${Math.max(6, (week.meters / max) * 100)}%` : '2px',
            }}
          />
        ))}
      </div>
      <div className="mt-2 flex h-4 gap-px font-mono text-[11px] text-fg3 sm:gap-0.5" aria-hidden="true">
        {weeks.map((week, index) => (
          <div key={week.start} className="relative min-w-0 flex-1">
            {ticks[index] && (
              <span className="absolute left-0 whitespace-nowrap">{ticks[index]}</span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export default WeeklyChart;

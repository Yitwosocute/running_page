import {
  Activity,
  convertMovingTime2Sec,
  formatPace,
  filterCityRuns,
  filterTitleRuns,
  filterYearRuns,
  sortDateFunc,
} from './utils';

export type SortKey = 'KM' | 'Pace' | 'BPM' | 'Time' | 'Date';
export type SortDirection = 'ascending' | 'descending';

export interface RunSort {
  key: SortKey;
  direction: SortDirection;
}

export interface RunFilter {
  year: string;
  group?: { kind: 'city' | 'period'; value: string };
}

export const selectRuns = (runs: Activity[], { year, group }: RunFilter) => {
  const yearRuns =
    year === 'Total' ? runs : runs.filter((run) => filterYearRuns(run, year));
  if (!group) return yearRuns;
  const matches = group.kind === 'city' ? filterCityRuns : filterTitleRuns;
  return yearRuns.filter((run) => matches(run, group.value));
};

export const sortRuns = (
  runs: readonly Activity[],
  { key, direction }: RunSort
) => {
  const sign = direction === 'ascending' ? 1 : -1;
  return [...runs].sort((a, b) => {
    switch (key) {
      case 'KM':
        return sign * (a.distance - b.distance);
      case 'Pace':
        return sign * (b.average_speed - a.average_speed);
      case 'BPM': {
        const first = a.average_heartrate;
        const second = b.average_heartrate;
        if (!first || !second)
          return Number(Boolean(second)) - Number(Boolean(first));
        return sign * (first - second);
      }
      case 'Time':
        return (
          sign *
          (convertMovingTime2Sec(a.moving_time) -
            convertMovingTime2Sec(b.moving_time))
        );
      case 'Date':
        return sign * sortDateFunc(b, a);
    }
  });
};

export const summarizeRuns = (runs: readonly Activity[]) => {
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
    km: (sumDistance / 1000).toLocaleString('en-US', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }),
    pace: formatPace(totalMetersAvail / totalSecondsAvail),
    streak,
    avgHeartRate: heartRateCount
      ? (heartRate / heartRateCount).toFixed(0)
      : null,
    heartRateCount,
  };
};

export interface WeekBar {
  start: string; // Monday, YYYY-MM-DD
  meters: number;
  current: boolean;
}

// One bar per Monday-based week: the whole selected year (up to today), or the
// last 52 weeks for 'Total'. Calendar dates are compared in UTC to dodge DST.
export const weeklySeries = (
  runs: readonly Activity[],
  year: string,
  today = new Date()
): WeekBar[] => {
  const dayMs = 86400000;
  const weekMs = 7 * dayMs;
  const mondayOf = (utc: number) =>
    utc - ((new Date(utc).getUTCDay() + 6) % 7) * dayMs;
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  let first: number;
  let last: number;
  if (year === 'Total') {
    last = mondayOf(now);
    first = last - 51 * weekMs;
  } else {
    const y = Number(year);
    first = mondayOf(Date.UTC(y, 0, 1));
    last = mondayOf(Math.min(Date.UTC(y, 11, 31), now));
  }
  const currentMonday = mondayOf(now);
  const weeks: WeekBar[] = [];
  for (let monday = first; monday <= last; monday += weekMs) {
    weeks.push({
      start: new Date(monday).toISOString().slice(0, 10),
      meters: 0,
      current: monday === currentMonday,
    });
  }
  for (const run of runs) {
    const date = Date.parse(run.start_date_local.slice(0, 10));
    if (date > now) continue;
    const week = weeks[Math.floor((date - first) / weekMs)];
    if (week) week.meters += run.distance || 0;
  }
  return weeks;
};

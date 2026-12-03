import { useState } from 'react';
import {
  sortDateFunc,
  sortDateFuncReverse,
  convertMovingTime2Sec,
  Activity,
  RunIds,
} from '@/utils/utils';
import RunRow from './RunRow';
import styles from './style.module.css';

interface IRunTableProperties {
  runs: Activity[];
  locateActivity: (_runIds: RunIds) => void;
  setActivity: (_runs: Activity[]) => void;
  runIndex: number;
  setRunIndex: (_index: number) => void;
}

type SortFunc = (_a: Activity, _b: Activity) => number;
type SortKey = 'KM' | 'Pace' | 'BPM' | 'Time' | 'Date';

const COLUMN_LABELS: Record<SortKey, string> = {
  KM: '公里',
  Pace: '配速',
  BPM: '心率',
  Time: '用时',
  Date: '日期',
};

const RunTable = ({
  runs,
  locateActivity,
  setActivity,
  runIndex,
  setRunIndex,
}: IRunTableProperties) => {
  const [sortFuncInfo, setSortFuncInfo] = useState<SortKey | ''>('');
  // The heart rate column only appears once at least one run has heart rate data.
  const hasHeartRate = runs.some((r) => r.average_heartrate);

  const sortKMFunc: SortFunc = (a, b) =>
    sortFuncInfo === 'KM' ? a.distance - b.distance : b.distance - a.distance;
  const sortPaceFunc: SortFunc = (a, b) =>
    sortFuncInfo === 'Pace'
      ? a.average_speed - b.average_speed
      : b.average_speed - a.average_speed;
  const sortBPMFunc: SortFunc = (a, b) =>
    sortFuncInfo === 'BPM'
      ? (a.average_heartrate ?? 0) - (b.average_heartrate ?? 0)
      : (b.average_heartrate ?? 0) - (a.average_heartrate ?? 0);
  const sortRunTimeFunc: SortFunc = (a, b) => {
    const aTotalSeconds = convertMovingTime2Sec(a.moving_time);
    const bTotalSeconds = convertMovingTime2Sec(b.moving_time);
    return sortFuncInfo === 'Time'
      ? aTotalSeconds - bTotalSeconds
      : bTotalSeconds - aTotalSeconds;
  };
  const sortDateFuncClick =
    sortFuncInfo === 'Date' ? sortDateFunc : sortDateFuncReverse;
  const sortFuncMap = new Map<SortKey, SortFunc>([
    ['KM', sortKMFunc],
    ['Pace', sortPaceFunc],
    ...(hasHeartRate ? [['BPM', sortBPMFunc] as [SortKey, SortFunc]] : []),
    ['Time', sortRunTimeFunc],
    ['Date', sortDateFuncClick],
  ]);

  const handleSort = (key: SortKey) => {
    setRunIndex(-1);
    setSortFuncInfo(sortFuncInfo === key ? '' : key);
    setActivity(runs.sort(sortFuncMap.get(key)));
  };

  return (
    <div className={styles.tableContainer}>
      <table className={styles.runTable} cellSpacing="0" cellPadding="0">
        <thead>
          <tr>
            <th aria-label="名称" />
            {Array.from(sortFuncMap.keys()).map((k) => (
              <th
                key={k}
                className={k === 'BPM' ? styles.hideOnMobile : undefined}
              >
                <button type="button" onClick={() => handleSort(k)}>
                  {COLUMN_LABELS[k]}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {runs.map((run, elementIndex) => (
            <RunRow
              key={run.run_id}
              elementIndex={elementIndex}
              locateActivity={locateActivity}
              run={run}
              runIndex={runIndex}
              setRunIndex={setRunIndex}
              showHeartRate={hasHeartRate}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RunTable;

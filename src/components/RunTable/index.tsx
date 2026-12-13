import type { Activity } from '@/utils/utils';
import type { RunSort, SortKey } from '@/utils/yearbook';
import RunRow from './RunRow';
import styles from './style.module.css';

interface RunTableProps {
  runs: Activity[];
  selectedRunId: number | null;
  inlineDetails: boolean;
  sort: RunSort;
  onSort: (_key: SortKey) => void;
  onSelect: (_runId: number) => void;
  onShowMap: () => void;
}

const columns: { key: SortKey; label: string }[] = [
  { key: 'KM', label: '公里' },
  { key: 'Pace', label: '配速' },
  { key: 'BPM', label: '心率' },
  { key: 'Time', label: '用时' },
  { key: 'Date', label: '日期' },
];

const RunTable = ({
  runs,
  selectedRunId,
  inlineDetails,
  sort,
  onSort,
  onSelect,
  onShowMap,
}: RunTableProps) => (
  <section aria-labelledby="run-records-heading">
    <h2 id="run-records-heading" className="mb-2 text-sm text-fg2">
      跑步记录
    </h2>
    <table className={styles.runTable}>
      <thead>
        <tr>
          <th scope="col" className="text-left">
            类型
          </th>
          {columns.map(({ key, label }) => (
            <th
              key={key}
              scope="col"
              aria-sort={sort.key === key ? sort.direction : undefined}
            >
              <button type="button" onClick={() => onSort(key)}>
                {label}
                {sort.key === key && (
                  <span aria-hidden="true">
                    {sort.direction === 'ascending' ? '↑' : '↓'}
                  </span>
                )}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {runs.map((run) => (
          <RunRow
            key={run.run_id}
            run={run}
            selected={selectedRunId === run.run_id}
            inlineDetails={inlineDetails}
            onSelect={() => onSelect(run.run_id)}
            onShowMap={onShowMap}
          />
        ))}
        {runs.length === 0 && (
          <tr>
            <td colSpan={6} className="px-2 py-4 text-fg2">
              这个范围没有跑步记录
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </section>
);

export default RunTable;

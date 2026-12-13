import { Fragment, useMemo, useState } from 'react';
import { yearLabel, YearSVGPreview } from '@/components/YearStat';
import useActivities from '@/hooks/useActivities';
import { filterYearRuns } from '@/utils/utils';
import { summarizeRuns } from '@/utils/yearbook';

const YearsStat = ({ year }: { year: string }) => {
  const { activities, years } = useActivities();
  const rows = useMemo(
    () =>
      [...years, 'Total'].map((year) => ({
        year,
        ...summarizeRuns(
          year === 'Total'
            ? activities
            : activities.filter((run) => filterYearRuns(run, year))
        ),
      })),
    [activities, years]
  );
  const [previewYear, setPreviewYear] = useState('');
  return (
    <section aria-labelledby="history-heading">
      <h2 id="history-heading" className="mb-2 text-sm text-fg2">
        历史年份
      </h2>
      <table className="w-full text-right text-sm">
        <thead className="text-xs text-fg2">
          <tr>
            <th scope="col" className="pb-2 text-left font-normal">
              年份
            </th>
            <th scope="col" className="pb-2 font-normal">
              次数
            </th>
            <th scope="col" className="pb-2 font-normal">
              公里
            </th>
            <th scope="col" className="pb-2 font-normal">
              配速
            </th>
            <th scope="col" className="pb-2 font-normal">
              <span className="sr-only">轨迹预览</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Fragment key={row.year}>
              <tr
                className={
                  row.year === year
                    ? 'border-t border-line text-fg'
                    : 'border-t border-line text-fg2'
                }
              >
                <th
                  scope="row"
                  className="py-2 text-left font-mono font-normal"
                  aria-current={row.year === year ? 'true' : undefined}
                >
                  {yearLabel(row.year)}
                </th>
                <td className="font-mono tabular-nums">{row.count}</td>
                <td className="font-mono tabular-nums">{row.km}</td>
                <td className="font-mono tabular-nums">{row.pace}</td>
                <td>
                  {row.year !== 'Total' && (
                    <button
                      type="button"
                      className="min-h-11 min-w-11 rounded-lg text-xs text-fg3 transition-colors hover:bg-raised hover:text-fg"
                      aria-label={`${yearLabel(row.year)}轨迹预览`}
                      aria-expanded={previewYear === row.year}
                      onClick={() =>
                        setPreviewYear(previewYear === row.year ? '' : row.year)
                      }
                    >
                      {previewYear === row.year ? '收起' : '预览'}
                    </button>
                  )}
                </td>
              </tr>
              {previewYear === row.year && (
                <tr>
                  <td colSpan={5} className="py-2">
                    <YearSVGPreview year={row.year} />
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </section>
  );
};

export default YearsStat;

import { useMemo, useState } from 'react';
import YearStat, {
  summarizeYear,
  yearLabel,
  YearSVGPreview,
} from '@/components/YearStat';
import useActivities from '@/hooks/useActivities';
import { IS_CHINESE } from '@/utils/const';

// Kept here rather than in utils/const.ts: editing that file trips GitHub push
// protection on the (public, pk.) Mapbox token it contains.
const introMessage = (firstYear: string, year: string): string =>
  IS_CHINESE
    ? `从 ${firstYear} 年开始记录，下面是${year === 'Total' ? '全部' : ` ${year} 年`}的数据`
    : `Running since ${firstYear}, the table shows ${year === 'Total' ? 'all' : year} data`;

const YearsStat = ({
  year,
  onClick,
}: {
  year: string;
  onClick: (_year: string) => void;
}) => {
  const { activities, years } = useActivities();
  // Hovering a past year previews its route poster, as the old year cards did.
  const [previewYear, setPreviewYear] = useState('');
  const others = [...years, 'Total'].filter((y) => y !== year);
  const rows = useMemo(
    () => others.map((y) => ({ year: y, ...summarizeYear(activities, y) })),
    [activities, others.join()]
  );

  return (
    <div className="w-full">
      <p className="text-sm leading-relaxed text-fg2">
        {introMessage(years[years.length - 1], year)}
      </p>
      <hr />
      <YearStat year={year} onClick={onClick} />
      <hr />
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-fg3">
            <th className="pb-2 pl-2 text-left font-normal">年份</th>
            <th className="pb-2 text-right font-normal">次数</th>
            <th className="pb-2 text-right font-normal">公里</th>
            <th className="pb-2 pr-2 text-right font-normal">配速</th>
          </tr>
        </thead>
        <tbody className="font-mono tabular-nums">
          {rows.map((r) => (
            <tr
              key={r.year}
              className="h-9 cursor-pointer text-fg2 transition-colors hover:bg-raised hover:text-fg"
              onClick={() => onClick(r.year)}
              onMouseEnter={() => setPreviewYear(r.year)}
              onMouseLeave={() => setPreviewYear('')}
            >
              <td className="rounded-l-md pl-2 font-sans text-fg">
                {yearLabel(r.year)}
              </td>
              <td className="text-right">{r.count}</td>
              <td className="text-right">{r.km}</td>
              <td className="rounded-r-md pr-2 text-right">{r.pace}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {previewYear && previewYear !== 'Total' && (
        <YearSVGPreview year={previewYear} />
      )}
    </div>
  );
};

export default YearsStat;

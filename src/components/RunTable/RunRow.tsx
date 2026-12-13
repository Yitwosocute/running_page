import { useRef } from 'react';
import { formatPace, formatRunTime, titleForRun } from '@/utils/utils';
import type { Activity } from '@/utils/utils';
import RouteGlyph from '@/components/RouteGlyph';
import RunDetails, { heartRateLabel } from './RunDetails';
import styles from './style.module.css';

interface RunRowProps {
  run: Activity;
  selected: boolean;
  inlineDetails: boolean;
  onSelect: () => void;
  onShowMap: () => void;
}

const RunRow = ({
  run,
  selected,
  inlineDetails,
  onSelect,
  onShowMap,
}: RunRowProps) => {
  const button = useRef<HTMLButtonElement>(null);
  const openingTop = useRef<number>();
  const title = titleForRun(run);
  const day = run.start_date_local.slice(0, 10);
  const time = run.start_date_local.slice(11, 16);
  const detailId = `run-detail-${run.run_id}`;
  const closeDetails = () => {
    onSelect();
    window.requestAnimationFrame(() => {
      const anchor = button.current;
      if (!anchor) return;
      const { top, height } = anchor.getBoundingClientRect();
      const target = Math.max(
        0,
        Math.min(openingTop.current ?? top, window.innerHeight - height)
      );
      if (top !== target) window.scrollBy({ top: top - target });
      anchor.focus({ preventScroll: true });
    });
  };
  const toggle = () => {
    if (selected) {
      closeDetails();
    } else {
      openingTop.current = button.current?.getBoundingClientRect().top;
      onSelect();
    }
  };

  return (
    <>
      <tr
        className={selected ? styles.selected : styles.runRow}
        onClick={toggle}
      >
        <th scope="row">
          <button
            ref={button}
            type="button"
            className={styles.rowButton}
            aria-label={`${day} ${time} ${title}`}
            aria-expanded={selected}
            aria-controls={selected ? detailId : undefined}
          >
            <RouteGlyph run={run} size={16} active={selected} />
            <span className="truncate">{title}</span>
          </button>
        </th>
        <td>{(run.distance / 1000).toFixed(2)}</td>
        <td>{run.average_speed ? formatPace(run.average_speed) : '—'}</td>
        <td>{heartRateLabel(run)}</td>
        <td>{formatRunTime(run.moving_time)}</td>
        <td className={styles.runDate}>
          <time dateTime={`${day}T${time}`}>
            <span className={styles.hideOnMobile}>{day.slice(0, 5)}</span>
            {day.slice(5)}
            <span className={styles.hideOnMobile}> {time}</span>
          </time>
        </td>
      </tr>
      {selected && (
        <tr className={inlineDetails ? undefined : 'lg:hidden'}>
          <td colSpan={6}>
            <div className="my-1 rounded-xl bg-card p-4" id={detailId}>
              <RunDetails run={run} />
              <div className="mt-2 flex flex-wrap gap-2">
                {run.summary_polyline ? (
                  <button
                    type="button"
                    className="min-h-11 rounded-lg border border-line px-3 transition-colors hover:bg-raised"
                    onClick={onShowMap}
                  >
                    在地图上看
                  </button>
                ) : (
                  <p className="flex items-center text-fg2">
                    这次跑步没有 GPS 轨迹
                  </p>
                )}
                <button
                  type="button"
                  className="min-h-11 rounded-lg px-3 text-fg2 transition-colors hover:bg-raised"
                  onClick={closeDetails}
                >
                  关闭详情
                </button>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export default RunRow;

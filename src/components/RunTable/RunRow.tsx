import {
  formatPace,
  titleForRun,
  formatRunTime,
  Activity,
  RunIds,
} from '@/utils/utils';
import styles from './style.module.css';

interface IRunRowProperties {
  elementIndex: number;
  locateActivity: (_runIds: RunIds) => void;
  run: Activity;
  runIndex: number;
  setRunIndex: (_ndex: number) => void;
  showHeartRate: boolean;
}

const RunRow = ({
  elementIndex,
  locateActivity,
  run,
  runIndex,
  setRunIndex,
  showHeartRate,
}: IRunRowProperties) => {
  const distance = (run.distance / 1000.0).toFixed(2);
  const pace = run.average_speed ? formatPace(run.average_speed) : '';
  const heartRate = run.average_heartrate;
  const runTime = formatRunTime(run.moving_time);
  // "2026-11-28 15:21:28" -> "2026-11-28 15:21"
  const date = run.start_date_local.slice(0, 16);
  const handleClick = () => {
    if (runIndex === elementIndex) {
      setRunIndex(-1);
      locateActivity([]);
      return;
    }
    setRunIndex(elementIndex);
    locateActivity([run.run_id]);
  };

  return (
    <tr
      className={`${styles.runRow} ${runIndex === elementIndex ? styles.selected : ''}`}
      key={run.start_date_local}
      onClick={handleClick}
    >
      <td>{titleForRun(run)}</td>
      <td>{distance}</td>
      <td>{pace}</td>
      {showHeartRate && (
        <td className={styles.hideOnMobile}>
          {heartRate ? heartRate.toFixed(0) : ''}
        </td>
      )}
      <td>{runTime}</td>
      <td className={styles.runDate}>
        <span className={styles.hideOnMobile}>{date.slice(0, 5)}</span>
        {date.slice(5, 10)}
        <span className={styles.hideOnMobile}>{date.slice(10)}</span>
      </td>
    </tr>
  );
};

export default RunRow;

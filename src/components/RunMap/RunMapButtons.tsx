import styles from './style.module.css';

interface RunMapButtonsProps {
  simpleBase?: boolean;
  onSwitchBase: () => void;
  onReplay?: () => void;
}

const RunMapButtons = ({
  simpleBase,
  onSwitchBase,
  onReplay,
}: RunMapButtonsProps) => (
  <div className={styles.actions}>
    {simpleBase !== undefined && (
      <button
        type="button"
        className={styles.action}
        aria-pressed={simpleBase}
        onClick={onSwitchBase}
      >
        简洁底图
      </button>
    )}
    {onReplay && (
      <button type="button" className={styles.action} onClick={onReplay}>
        回放轨迹
      </button>
    )}
  </div>
);

export default RunMapButtons;

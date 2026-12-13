import styles from './style.module.css';

interface LightsProps {
  setLights: (_lights: boolean) => void;
  lights: boolean;
}

const LightsControl = ({ setLights, lights }: LightsProps) => (
  <div className={styles.lights}>
    <button
      type="button"
      className={styles.action}
      aria-label="底图亮灯"
      aria-pressed={lights}
      title={lights ? '关闭底图亮灯' : '开启底图亮灯'}
      onClick={() => setLights(!lights)}
    >
      {lights ? '关灯' : '开灯'}
    </button>
  </div>
);

export default LightsControl;

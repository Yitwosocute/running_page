import useActivities from '@/hooks/useActivities';
import { yearLabel } from '@/components/YearStat';
import styles from './style.module.css';

const RunMapButtons = ({
  changeYear,
  thisYear,
}: {
  changeYear: (_year: string) => void;
  thisYear: string;
}) => {
  const { years } = useActivities();
  const yearsButtons = [...years, 'Total'];

  return (
    <ul className={styles.buttons}>
      {yearsButtons.map((year) => (
        <li key={`${year}button`}>
          <button
            type="button"
            className={`${styles.button} ${year === thisYear ? styles.selected : ''}`}
            onClick={() => changeYear(year)}
          >
            {yearLabel(year)}
          </button>
        </li>
      ))}
    </ul>
  );
};

export default RunMapButtons;

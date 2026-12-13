import Stat from '@/components/Stat';
import useActivities from '@/hooks/useActivities';

const PeriodStat = ({
  onClick,
  selected,
}: {
  onClick: (_period: string) => void;
  selected?: string;
}) => {
  const { runPeriod } = useActivities();
  const periodArr = Object.entries(runPeriod).sort((a, b) => b[1] - a[1]);
  return (
    <section aria-label="按时段筛选">
      <h3 className="text-sm text-fg2">时段</h3>
      {periodArr.map(([period, times]) => (
        <Stat
          key={period}
          value={period}
          description={`${times} 次`}
          citySize={3}
          pressed={selected === period}
          onClick={() => onClick(period)}
        />
      ))}
    </section>
  );
};

export default PeriodStat;

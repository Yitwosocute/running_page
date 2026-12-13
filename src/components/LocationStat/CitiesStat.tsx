import Stat from '@/components/Stat';
import useActivities from '@/hooks/useActivities';

const CitiesStat = ({
  onClick,
  selected,
}: {
  onClick: (_city: string) => void;
  selected?: string;
}) => {
  const { cities } = useActivities();
  const citiesArr = Object.entries(cities).sort((a, b) => b[1] - a[1]);
  if (citiesArr.length === 0) return null;
  return (
    <section aria-label="按城市筛选">
      <h3 className="text-sm text-fg2">城市</h3>
      {citiesArr.map(([city, distance]) => (
        <Stat
          key={city}
          value={city}
          description={`${(distance / 1000).toFixed(0)} 公里`}
          citySize={3}
          pressed={selected === city}
          onClick={() => onClick(city)}
        />
      ))}
    </section>
  );
};

export default CitiesStat;

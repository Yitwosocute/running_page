import Stat from '@/components/Stat';
import useActivities from '@/hooks/useActivities';

// only support China for now
const CitiesStat = ({ onClick }: { onClick: (_city: string) => void }) => {
  const { cities } = useActivities();

  const citiesArr = Object.entries(cities);
  citiesArr.sort((a, b) => b[1] - a[1]);
  if (citiesArr.length === 0) {
    return null;
  }
  return (
    <section>
      {citiesArr.map(([city, distance]) => (
        <Stat
          key={city}
          value={city}
          description={`${(distance / 1000).toFixed(0)} km`}
          citySize={3}
          onClick={() => onClick(city)}
        />
      ))}
      <hr />
    </section>
  );
};

export default CitiesStat;

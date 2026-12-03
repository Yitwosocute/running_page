import Stat from '@/components/Stat';
import useActivities from '@/hooks/useActivities';

// only support China for now
const LocationSummary = () => {
  const { years, countries, provinces, cities } = useActivities();
  return (
    <section>
      <div className="grid grid-cols-4 gap-4">
        <Stat value={years.length} description="年份" />
        <Stat value={countries.length} description="国家" />
        <Stat value={provinces.length} description="省份" />
        <Stat value={Object.keys(cities).length} description="城市" />
      </div>
      <hr />
    </section>
  );
};

export default LocationSummary;

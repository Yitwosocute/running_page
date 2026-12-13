import type { RunFilter } from '@/utils/yearbook';
import CitiesStat from './CitiesStat';
import LocationSummary from './LocationSummary';
import PeriodStat from './PeriodStat';

const LocationStat = ({
  group,
  onSelect,
}: {
  group: RunFilter['group'];
  onSelect: (_group: NonNullable<RunFilter['group']>) => void;
}) => (
  <details className="border-y border-line">
    <summary className="min-h-11 cursor-pointer py-3 text-sm text-fg2 transition-colors hover:text-fg">
      城市与时段
    </summary>
    <div className="pb-3">
      <LocationSummary />
      <CitiesStat
        selected={group?.kind === 'city' ? group.value : undefined}
        onClick={(value) => onSelect({ kind: 'city', value })}
      />
      <PeriodStat
        selected={group?.kind === 'period' ? group.value : undefined}
        onClick={(value) => onSelect({ kind: 'period', value })}
      />
    </div>
  </details>
);

export default LocationStat;

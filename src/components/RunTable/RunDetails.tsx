import type { Activity } from '@/utils/utils';
import { formatPace, formatRunTime } from '@/utils/utils';

export const heartRateLabel = (run: Activity) =>
  run.average_heartrate ? run.average_heartrate.toFixed(0) : '—';

const RunDetails = ({ run }: { run: Activity }) => (
  <dl className="grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-4">
    <div className="col-span-2 sm:col-span-4">
      <dt className="sr-only">日期时间</dt>
      <dd className="font-mono">{run.start_date_local.slice(0, 16)}</dd>
    </div>
    <div>
      <dt className="text-xs text-fg3">距离</dt>
      <dd className="font-mono">{(run.distance / 1000).toFixed(2)} 公里</dd>
    </div>
    <div>
      <dt className="text-xs text-fg3">配速</dt>
      <dd className="font-mono">
        {run.average_speed ? formatPace(run.average_speed) : '—'}
      </dd>
    </div>
    <div>
      <dt className="text-xs text-fg3">用时</dt>
      <dd className="font-mono">{run.moving_time ? formatRunTime(run.moving_time) : '—'}</dd>
    </div>
    <div>
      <dt className="text-xs text-fg3">心率</dt>
      <dd className="font-mono">{heartRateLabel(run)}</dd>
    </div>
  </dl>
);

export default RunDetails;

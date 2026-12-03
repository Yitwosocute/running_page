import { intComma } from '@/utils/utils';

interface IStatProperties {
  value: string | number;
  description: string;
  className?: string;
  // Kept for compatibility: when set, the stat renders as a list row.
  citySize?: number;
  onClick?: () => void;
}

// Figure: muted label above a tabular figure. Row: name left, value right.
const Stat = ({
  value,
  description,
  className = '',
  citySize,
  onClick,
}: IStatProperties) => {
  if (citySize) {
    return (
      <button
        type="button"
        className={`flex h-9 w-full items-center justify-between rounded-md px-2 text-left text-sm transition-colors hover:bg-raised ${className}`}
        onClick={onClick}
      >
        <span className="text-fg">{intComma(value.toString())}</span>
        <span className="font-mono tabular-nums text-fg2">
          {description.trim()}
        </span>
      </button>
    );
  }
  return (
    <div className={className} onClick={onClick}>
      <div className="text-xs text-fg3">{description.trim()}</div>
      <div className="mt-1 font-mono text-xl font-medium tabular-nums text-fg">
        {intComma(value.toString())}
      </div>
    </div>
  );
};

export default Stat;

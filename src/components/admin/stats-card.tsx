import { cn } from '@/lib/utils';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  description?: string;
  trend?: { value: number; isPositive: boolean };
  className?: string;
}

export function StatsCard({ title, value, icon, description, trend, className }: StatsCardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-navy-800 bg-navy-900 p-5 transition-all hover:border-navy-700',
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-polar-400">{title}</p>
          <p className="mt-1 text-2xl font-bold text-white">{value}</p>
          {description && (
            <p className="mt-1 text-xs text-polar-500">{description}</p>
          )}
          {trend && (
            <p
              className={cn(
                'mt-1 text-xs font-medium',
                trend.isPositive ? 'text-emerald-400' : 'text-red-400',
              )}
            >
              {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%{' '}
              <span className="text-polar-500">vs mês anterior</span>
            </p>
          )}
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/10">
          {icon}
        </div>
      </div>
    </div>
  );
}

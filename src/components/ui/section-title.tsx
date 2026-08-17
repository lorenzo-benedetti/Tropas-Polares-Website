import { cn } from '@/lib/utils';

interface SectionTitleProps {
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
  className?: string;
}

export function SectionTitle({ title, subtitle, align = 'center', className }: SectionTitleProps) {
  return (
    <div
      className={cn(
        'mb-10',
        align === 'center' && 'text-center',
        className,
      )}
    >
      <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-lg text-polar-400">{subtitle}</p>
      )}
      <div
        className={cn(
          'mt-4 h-1 w-20 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600',
          align === 'center' && 'mx-auto',
        )}
      />
    </div>
  );
}

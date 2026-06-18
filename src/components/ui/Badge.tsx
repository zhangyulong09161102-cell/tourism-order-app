import { cn } from '@/lib/utils';

type BadgeVariant = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'in_progress' | 'default';

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}

export function Badge({ variant = 'default', className, children }: BadgeProps) {
  const variantClasses: Record<BadgeVariant, string> = {
    pending: 'badge-pending',
    confirmed: 'badge-confirmed',
    completed: 'badge-completed',
    cancelled: 'badge-cancelled',
    in_progress: 'badge-in-progress',
    default: 'bg-gray-100 text-gray-800',
  };

  return (
    <span className={cn('badge', variantClasses[variant], className)}>
      {children}
    </span>
  );
}

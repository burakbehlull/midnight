import { AlertCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ErrorMessageProps {
  title?: string;
  message: string;
  variant?: 'error' | 'warning';
  className?: string;
}

export function ErrorMessage({
  title = 'Hata',
  message,
  variant = 'error',
  className,
}: ErrorMessageProps) {
  const Icon = variant === 'error' ? XCircle : AlertCircle;
  const colorClasses = variant === 'error' 
    ? 'bg-red-500/10 border-red-500/20 text-red-500' 
    : 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500';

  return (
    <div className={cn('rounded-lg border p-4', colorClasses, className)}>
      <div className="flex items-start gap-3">
        <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="font-semibold mb-1">{title}</h3>
          <p className="text-sm opacity-90">{message}</p>
        </div>
      </div>
    </div>
  );
}

// src/components/LocationTypeBadge.tsx
import { locationTypeOptions } from '@/types/enums';

interface LocationTypeBadgeProps {
  type: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const colorClasses = {
  orange: {
    bg: 'bg-orange-100',
    text: 'text-orange-700',
    border: 'border-orange-300',
  },
  purple: {
    bg: 'bg-purple-100',
    text: 'text-purple-700',
    border: 'border-purple-300',
  },
  teal: {
    bg: 'bg-teal-100',
    text: 'text-teal-700',
    border: 'border-teal-300',
  },
  green: {
    bg: 'bg-green-100',
    text: 'text-green-700',
    border: 'border-green-300',
  },
  blue: {
    bg: 'bg-blue-100',
    text: 'text-blue-700',
    border: 'border-blue-300',
  },
};

const sizeClasses = {
  sm: 'w-6 h-6 text-xs',
  md: 'w-7 h-7 text-sm',
  lg: 'w-8 h-8 text-base',
};

export default function LocationTypeBadge({ type, size = 'md', showLabel = false }: LocationTypeBadgeProps) {
  const locType = locationTypeOptions.find(opt => opt.value === type);

  if (!locType) return null;

  const colors = colorClasses[locType.color as keyof typeof colorClasses] || colorClasses.orange;
  const sizeClass = sizeClasses[size];

  return (
    <div className="inline-flex items-center gap-2">
      <div
        className={`${sizeClass} ${colors.bg} ${colors.text} ${colors.border} border rounded-md flex items-center justify-center font-bold`}
        title={locType.label}
      >
        {locType.abbr}
      </div>
      {showLabel && (
        <span className="text-sm text-gray-700">{locType.label}</span>
      )}
    </div>
  );
}

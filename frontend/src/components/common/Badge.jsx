const VARIANT_STYLES = {
  default: 'bg-gray-100 text-gray-800 border border-gray-200',
  gray: 'bg-gray-100 text-gray-800 border border-gray-200',
  success: 'bg-green-100 text-green-800 border border-green-200',
  green: 'bg-green-100 text-green-800 border border-green-200',
  warning: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
  yellow: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
  danger: 'bg-red-100 text-red-800 border border-red-200',
  red: 'bg-red-100 text-red-800 border border-red-200',
  info: 'bg-blue-100 text-blue-800 border border-blue-200',
  blue: 'bg-blue-100 text-blue-800 border border-blue-200',
  low: 'bg-green-100 text-green-800 border border-green-200',
  medium: 'bg-yellow-100 text-yellow-800 border border-yellow-200',
  high: 'bg-red-100 text-red-800 border border-red-200',
};

const SIZES = {
  sm: 'text-xs px-2.5 py-0.5',
  md: 'text-xs px-2.5 py-1',
  lg: 'text-sm px-3 py-1',
};

const Badge = ({ children, variant, color, size = 'md', className = '' }) => {
  const key = variant || color || 'default';
  const styleClass = VARIANT_STYLES[key] || VARIANT_STYLES.default;
  const sizeClass = SIZES[size] || SIZES.md;

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full ${styleClass} ${sizeClass} ${className}`}
    >
      {children}
    </span>
  );
};

export default Badge;

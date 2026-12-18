import { HelpCircle } from 'lucide-react';

const Tooltip = ({ text }) => {
  if (!text) return null;
  return (
    <span className="relative group inline-flex items-center ml-1 align-middle">
      <button
        type="button"
        aria-label={text}
        className="text-gray-400 hover:text-gray-600 focus:outline-none focus:text-primary-600"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 px-2.5 py-1.5 bg-navy-900 text-white text-xs rounded-md shadow-lg z-40 text-left font-normal leading-snug"
      >
        {text}
      </span>
    </span>
  );
};

export default Tooltip;

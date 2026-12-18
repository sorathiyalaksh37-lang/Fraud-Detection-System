import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  TrendingUp,
  FileSearch,
  Layers,
  GitCompare,
  History,
  Activity,
  Shield,
  HelpCircle,
  X,
} from 'lucide-react';

const navigation = [
  { name: 'Overview', href: '/', icon: LayoutDashboard },
  { name: 'Single Check', href: '/predict', icon: FileSearch },
  { name: 'Bulk Analysis', href: '/batch', icon: Layers },
  { name: 'Model Comparison', href: '/compare', icon: GitCompare },
  { name: 'Transaction History', href: '/history', icon: History },
  { name: 'Fraud Analytics', href: '/analytics', icon: TrendingUp },
  { name: 'System Monitoring', href: '/monitoring', icon: Activity },
  { name: 'Help & Guide', href: '/help', icon: HelpCircle },
];

const Sidebar = ({ isOpen, onClose }) => {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-navy-900/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-navy-900 text-gray-100 flex flex-col transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:inset-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-navy-800 bg-navy-950">
          <div className="flex items-center min-w-0">
            <div className="p-2 rounded-lg bg-primary-500/15 border border-primary-500/30 flex-shrink-0">
              <Shield className="w-6 h-6 text-primary-500" />
            </div>
            <div className="ml-3 min-w-0">
              <h1 className="text-lg font-bold text-white tracking-tight leading-tight truncate">
                FraudGuard
              </h1>
              <p className="text-[11px] text-gray-400 truncate">
                Intelligent Fraud Detection
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded-md text-gray-400 hover:text-white hover:bg-navy-800"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              end={item.href === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-colors duration-150 ${
                  isActive
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-gray-300 hover:bg-navy-800 hover:text-white'
                }`
              }
            >
              <item.icon className="w-4 h-4 mr-3 flex-shrink-0" />
              <span className="truncate">{item.name}</span>
            </NavLink>
          ))}
        </nav>

        {/* Prototype Status Footer */}
        <div className="px-4 py-3.5 border-t border-navy-800 bg-navy-950">
          <p className="text-xs font-medium text-gray-300">FraudGuard Platform</p>
          <p className="text-[11px] text-gray-500 mt-0.5">
            V1 (XGBoost 0.15) · V2 (LightGBM 0.50)
          </p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

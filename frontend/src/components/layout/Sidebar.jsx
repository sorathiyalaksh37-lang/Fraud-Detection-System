import React from 'react';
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
} from 'lucide-react';

const navigation = [
  { name: 'Overview', href: '/', icon: LayoutDashboard },
  { name: 'Fraud Analytics', href: '/analytics', icon: TrendingUp },
  { name: 'Single Prediction', href: '/predict', icon: FileSearch },
  { name: 'Batch Prediction', href: '/batch', icon: Layers },
  { name: 'Model Comparison', href: '/compare', icon: GitCompare },
  { name: 'Transaction History', href: '/history', icon: History },
  { name: 'Monitoring', href: '/monitoring', icon: Activity },
];

const Sidebar = ({ isOpen, onClose }) => {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-gray-900 bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-navy-900 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center px-6 py-4 border-b border-navy-800">
            <Shield className="w-8 h-8 text-primary-500" />
            <div className="ml-3">
              <h1 className="text-lg font-bold text-white">Fraud Detection</h1>
              <p className="text-xs text-gray-400">System</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {navigation.map((item) => (
              <NavLink
                key={item.name}
                to={item.href}
                onClick={() => onClose()}
                className={({ isActive }) =>
                  `flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
                    isActive
                      ? 'bg-navy-800 text-white'
                      : 'text-gray-300 hover:bg-navy-800 hover:text-white'
                  }`
                }
              >
                <item.icon className="w-5 h-5 mr-3" />
                {item.name}
              </NavLink>
            ))}
          </nav>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-navy-800">
            <p className="text-xs text-gray-500">Phase 9.5 - Frontend</p>
            <p className="text-xs text-gray-600 mt-1">v1.0.0</p>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;

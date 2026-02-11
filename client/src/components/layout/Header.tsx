import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui';

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="bg-slate-900 text-white p-4 shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <svg
              className="w-6 h-6 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <h1 className="text-xl font-extrabold tracking-tight hidden md:block uppercase">
            GRC Sentinel
          </h1>
        </Link>

        <nav className="flex items-center gap-4">
          <Link
            to="/dashboard"
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              isActive('/dashboard')
                ? 'bg-slate-800 text-blue-400'
                : 'hover:bg-slate-800'
            }`}
          >
            Dashboard
          </Link>
          <Link
            to="/workbook"
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              isActive('/workbook')
                ? 'bg-slate-800 text-blue-400'
                : 'hover:bg-slate-800'
            }`}
          >
            Workbook
          </Link>

          <div className="h-6 w-px bg-slate-700 mx-2 hidden md:block" />

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex flex-col items-end">
              <span className="text-xs font-bold text-slate-400 uppercase">
                {user?.name}
              </span>
              <span className="text-[10px] text-slate-500 capitalize">
                {user?.role}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="bg-slate-700 hover:bg-red-900 px-3 py-1.5 rounded-md text-xs font-bold transition-all"
            >
              Log Out
            </button>
          </div>

          <Button onClick={() => navigate('/risks/new')} size="sm">
            + New Risk
          </Button>
        </nav>
      </div>
    </header>
  );
};

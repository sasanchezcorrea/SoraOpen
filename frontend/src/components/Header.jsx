import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from './ThemeToggle';

const Header = () => {
  const { theme } = useTheme();

  return (
    <header className={`${theme.bg.header} ${theme.border.primary} border-b backdrop-blur-md sticky top-0 z-50`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Brand */}
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-lg flex items-center justify-center ${theme.effects.glow}`}>
              <span className="text-white font-bold text-lg">🎬</span>
            </div>
            <div>
              <h1 className={`text-xl font-bold ${theme.text.primary} ${theme.effects.neon}`}>
                Azure Sora Studio
              </h1>
              <p className={`text-sm ${theme.text.secondary}`}>
                Professional Video Generation
              </p>
            </div>
          </div>
          {/* Theme Toggle */}
          <div className="flex items-center">
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

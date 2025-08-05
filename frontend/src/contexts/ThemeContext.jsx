import React, { createContext, useContext, useState, useEffect } from 'react';
import { getTheme } from '../utils/theme';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  // Default to dark mode (Tokyo midnight theme)
  const [isDark, setIsDark] = useState(() => {
    // Check localStorage first, default to dark mode
    const savedTheme = localStorage.getItem('sora-theme');
    return savedTheme ? JSON.parse(savedTheme) : true;
  });

  const [theme, setTheme] = useState(() => getTheme(isDark));

  // Update theme when isDark changes
  useEffect(() => {
    setTheme(getTheme(isDark));
    localStorage.setItem('sora-theme', JSON.stringify(isDark));
    
    // Update document class for global styles
    if (isDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark(prev => !prev);
  };

  const value = {
    isDark,
    theme,
    toggleTheme,
    themeName: 'Tokyo Midnight'
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeProvider;

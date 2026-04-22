import React, { createContext, useState, useContext } from 'react';
import { lightTheme, darkTheme, sharedStyles } from '../theme';

// 1. Create the Context
export const ThemeContext = createContext();

// 2. Create the Provider Wrapper
export const ThemeProvider = ({ children }) => {
  // We default to Dark Mode for battery saving in the field
  const [isDarkMode, setIsDarkMode] = useState(false); 

  const toggleTheme = () => setIsDarkMode((prev) => !prev);

  // Pick the active palette based on the state
  const activeColors = isDarkMode ? darkTheme.colors : lightTheme.colors;

  return (
    <ThemeContext.Provider value={{ 
      isDarkMode, 
      toggleTheme, 
      colors: activeColors, 
      shared: sharedStyles 
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

// 3. A custom hook so we don't have to import useContext everywhere
export const useTheme = () => useContext(ThemeContext);
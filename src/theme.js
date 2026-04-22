// src/theme.js

// The Light Palette (High contrast for direct sunlight)
export const lightTheme = {
  colors: {
    background: '#F3F4F6', // Light gray background
    surface: '#FFFFFF',    // Pure white for cards/inputs
    primary: '#EF4444',    // Emergency Red
    text: '#111827',       // Dark slate for text
    textMuted: '#6B7280',  // Medium gray for subtitles
    success: '#10B981',    // Green
    border: '#E5E7EB'      // Light gray dividers
  }
};

// The Dark Palette (Battery saving & low-light ops)
export const darkTheme = {
  colors: {
    background: '#111827', 
    surface: '#1F2937',    
    primary: '#EF4444',    
    text: '#F9FAFB',       
    textMuted: '#9CA3AF',  
    success: '#10B981',    
    border: '#374151'      
  }
};

// Spacing, Typography, and Borders stay the exact same for both themes!
export const sharedStyles = {
  spacing: {
    xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
  },
  typography: {
    header: { fontSize: 28, fontWeight: 'bold' },
    title: { fontSize: 20, fontWeight: '600' },
    body: { fontSize: 16 },
    button: { fontSize: 18, fontWeight: 'bold' }
  },
  borderRadius: {
    md: 8, lg: 12, full: 9999,
  }
};
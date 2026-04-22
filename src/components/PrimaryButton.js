import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function PrimaryButton({ title, onPress, style, disabled }) { // <-- Accept disabled
  const { colors, shared } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.button,
        { 
          backgroundColor: colors.primary, 
          borderRadius: shared.borderRadius.md,
          opacity: disabled ? 0.6 : 1 // <-- Visually dim the button when locked
        },
        style
      ]}
      onPress={onPress}
      disabled={disabled} // <-- Physically lock the hardware touch events
    >
      <Text style={[
        shared.typography.button, 
        { color: '#FFFFFF' } 
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  }
});
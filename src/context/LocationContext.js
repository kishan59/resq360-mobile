import React, { createContext, useState, useEffect } from 'react';
import { AppState, View, Text, StyleSheet, Linking, TouchableOpacity, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from './ThemeContext';

export const LocationContext = createContext();

export const LocationProvider = ({ children }) => {
  const { colors, shared } = useTheme();
  
  const [hasLocationAccess, setHasLocationAccess] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  const verifyLocationHardware = async () => {
    try {
      // 1. Check if the physical GPS chip is actually turned ON in the phone OS
      const serviceEnabled = await Location.hasServicesEnabledAsync();
      if (!serviceEnabled) {
        setHasLocationAccess(false);
        setIsChecking(false);
        return;
      }

      // 2. Check if the App has permission to use the GPS chip
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        const { status: newStatus } = await Location.requestForegroundPermissionsAsync();
        setHasLocationAccess(newStatus === 'granted');
      } else {
        setHasLocationAccess(true);
      }
    } catch (error) {
      console.error("Hardware Location Check Failed:", error);
      setHasLocationAccess(false);
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    // Check when the app boots up
    verifyLocationHardware();

    // 🚨 The Kill Switch Listener: 
    // This detects if the user goes to their phone settings, turns off GPS, and comes back.
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'active') {
        verifyLocationHardware();
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // Show a blank screen/spinner for the millisecond we check the hardware
  if (isChecking) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // 🚨 THE STEEL DOOR: If GPS is off, completely block the app UI
  if (!hasLocationAccess) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background, padding: 20 }]}>
        <Ionicons name="location-outline" size={80} color={colors.primary} style={{ marginBottom: 20 }} />
        <Text style={[shared.typography.title, { color: colors.text, textAlign: 'center', marginBottom: 10 }]}>
          GPS Required
        </Text>
        <Text style={[shared.typography.body, { color: colors.textMuted, textAlign: 'center', marginBottom: 40 }]}>
          ResQ360 cannot operate without precise location data. Please turn on your device's Location Services and grant permissions to continue.
        </Text>
        
        <TouchableOpacity 
          style={[styles.button, { backgroundColor: colors.primary }]} 
          onPress={() => Linking.openSettings()}
        >
          <Text style={styles.buttonText}>Open Device Settings</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={{ marginTop: 30 }} 
          onPress={verifyLocationHardware}
        >
          <Text style={{ color: colors.primary, fontSize: 16, fontWeight: 'bold' }}>I turned it on, reload app</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // If GPS is on, render the actual app
  return (
    <LocationContext.Provider value={{ hasLocationAccess }}>
      {children}
    </LocationContext.Provider>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  button: { paddingVertical: 14, paddingHorizontal: 32, borderRadius: 8, width: '100%', alignItems: 'center' },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' }
});
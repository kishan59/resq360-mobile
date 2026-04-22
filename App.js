import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context'; 
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import NetInfo from '@react-native-community/netinfo';
import { useDatabase } from '@nozbe/watermelondb/react';

import { ThemeProvider, useTheme } from './src/context/ThemeContext'; 
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { LocationProvider } from './src/context/LocationContext';
import { DatabaseProvider } from '@nozbe/watermelondb/react';
import { database } from './src/database/index';
import { syncOfflineRescues } from './src/services/SyncService';

import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import RescueIntakeScreen from './src/screens/RescueIntakeScreen';

const Stack = createNativeStackNavigator();

// 🚨 We extract the Navigation into a separate component so it can use the Auth hook!
function MainNavigation() {
  const { userToken, isLoading } = useAuth();
  const database = useDatabase();
  const { colors } = useTheme();
  const syncInFlight = useRef(false);

  useEffect(() => {
    if (!userToken) return undefined;

    const triggerSync = async () => {
      const state = await NetInfo.fetch();
      if (syncInFlight.current || !state.isConnected || !state.isInternetReachable) return;

      syncInFlight.current = true;
      try {
        await syncOfflineRescues(database);
      } finally {
        syncInFlight.current = false;
      }
    };

    triggerSync();
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (syncInFlight.current || !state.isConnected || !state.isInternetReachable) return;
      syncInFlight.current = true;
      syncOfflineRescues(database)
        .catch(() => {})
        .finally(() => {
          syncInFlight.current = false;
        });
    });

    return unsubscribe;
  }, [userToken, database]);

  // Show a spinner while checking the hardware vault on boot
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {userToken == null ? (
          // IF NO TOKEN: Show only the Login Screen
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          // IF LOGGED IN: Show the Main App
          <>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="RescueIntake" component={RescueIntakeScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <DatabaseProvider database={database}>
        <ThemeProvider>
          <LocationProvider>
            <AuthProvider>
              <MainNavigation />
            </AuthProvider>
          </LocationProvider>
        </ThemeProvider>
      </DatabaseProvider>
    </SafeAreaProvider>
  );
}
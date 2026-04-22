import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useDatabase } from '@nozbe/watermelondb/react'; // 🚨 NEW

import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import PrimaryButton from '../components/PrimaryButton';
import { syncOfflineRescues } from '../services/SyncService'; // 🚨 NEW

export default function HomeScreen({ navigation }) {
  const { colors, shared, isDarkMode, toggleTheme } = useTheme();
  const { logout } = useAuth(); 
  
  const database = useDatabase();
  const [isSyncing, setIsSyncing] = useState(false);

  const handleLogout = async () => {
    try {
      await logout(); 
    } catch (error) {
      console.error("Failed to log out:", error);
    }
  };

  // 🚨 THE SYNC FUNCTION
  const handleManualSync = async () => {
    setIsSyncing(true);
    const result = await syncOfflineRescues(database);
    setIsSyncing(false);

    if (result.success && result.count > 0) {
      Alert.alert("Sync Complete", result.message);
    } else if (result.success && result.count === 0) {
      Alert.alert("Up to Date", "No offline records found.");
    } else if (!result.success && result.count > 0) {
      Alert.alert("Sync Partial", result.message);
    } else {
      Alert.alert("Sync Failed", result.message);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      
      {/* DASHBOARD HEADER & LOGOUT BUTTON */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[shared.typography.title, { color: colors.text }]}>Command Center</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={toggleTheme} style={styles.themeBtn}>
            <Ionicons name={isDarkMode ? 'sunny-outline' : 'moon-outline'} size={24} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={28} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.container}>
        
        <Text style={[shared.typography.header, { color: colors.text, marginBottom: 12, marginTop: 10 }]}> 
          Active Rescues
        </Text>
        <Text style={{ color: colors.textMuted, marginBottom: 18 }}>
          Auto-sync runs when connectivity returns. Manual sync remains as a fallback.
        </Text>

        {/* PLACEHOLDER: We will fetch the DB data and put the list here next! */}
        <View style={styles.emptyState}>
          <Ionicons name="paw-outline" size={64} color={colors.surface} />
          <Text style={{ color: colors.textMuted, marginTop: 16 }}>No active rescues found.</Text>
        </View>

        {/* 🚨 THE SYNC AND DISPATCH BUTTONS */}
        <View style={styles.bottomNav}>
          
          <TouchableOpacity 
            style={[styles.syncBtn, { backgroundColor: colors.surface, borderColor: colors.border }]} 
            onPress={handleManualSync}
            disabled={isSyncing}
          >
            {isSyncing ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="cloud-upload-outline" size={20} color={colors.primary} style={{ marginRight: 8 }} />
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: 'bold' }}>Sync Offline Data</Text>
              </View>
            )}
          </TouchableOpacity>

          <PrimaryButton 
            title="Start Field Intake" 
            onPress={() => navigation.navigate('RescueIntake')} 
          />
        </View>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  themeBtn: { padding: 4 },
  logoutBtn: { padding: 4 },
  container: { flex: 1, paddingHorizontal: 20 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  bottomNav: { paddingVertical: 20 },
  syncBtn: { paddingVertical: 14, borderWidth: 1, borderRadius: 8, marginBottom: 12, alignItems: 'center', justifyContent: 'center' }
});
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, KeyboardAvoidingView, Platform, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons'; // <-- NEW: For our theme icon

import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import PrimaryButton from '../components/PrimaryButton';

export default function LoginScreen() {
  const { colors, shared, isDarkMode, toggleTheme } = useTheme(); // <-- Grabbed theme state
  const { login } = useAuth();
  
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async () => {
    if (!phone || !password) {
      alert("Please enter both phone number and password.");
      return;
    }
    
    try {
      setIsLoggingIn(true);
      await login(phone, password);
    } catch (error) {
      alert("Login failed. Check your credentials.");
      console.error(error);
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      
      {/* 🚨 THEME TOGGLE HEADER */}
      <View style={styles.topBar}>
        <TouchableOpacity 
          style={[styles.themeBtn, { backgroundColor: colors.surface }]} 
          onPress={toggleTheme}
        >
          <Ionicons name={isDarkMode ? "sunny" : "moon"} size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardView}>
        {/* 🚨 ADDED SCROLLVIEW TO PREVENT KEYBOARD TRAP */}
        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          
          <View style={styles.branding}>
            <View style={[styles.logoPlaceholder, { backgroundColor: colors.primary }]}>
              <Text style={{ fontSize: 40 }}>🐾</Text>
            </View>
            <Text style={[shared.typography.header, { color: colors.text, marginTop: 16 }]}>ResQ360</Text>
            <Text style={[shared.typography.body, { color: colors.textMuted }]}>Field Ops Dispatch</Text>
          </View>

          <View style={styles.form}>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
              placeholder="Phone Number"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              autoCapitalize="none"
            />
            <View style={[styles.passwordWrap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <TextInput
                style={[styles.passwordInput, { color: colors.text }]}
                placeholder="Password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={styles.eyeBtn}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <PrimaryButton 
              title={isLoggingIn ? "Authenticating..." : "Secure Login"} 
              onPress={handleLogin} 
              disabled={isLoggingIn}
            />
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 20, paddingTop: 10 },
  themeBtn: { padding: 10, borderRadius: 20 },
  keyboardView: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  branding: { alignItems: 'center', marginBottom: 48 },
  logoPlaceholder: { width: 80, height: 80, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  form: { width: '100%' },
  input: { borderWidth: 1, borderRadius: 8, padding: 16, fontSize: 16, marginBottom: 16 },
  passwordWrap: { borderWidth: 1, borderRadius: 8, marginBottom: 16, flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1, padding: 16, fontSize: 16 },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 8 },
});
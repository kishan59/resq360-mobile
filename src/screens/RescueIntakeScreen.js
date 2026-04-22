import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Image, TextInput, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCameraPermissions, CameraView } from 'expo-camera';
import { Audio } from 'expo-av';
import * as Location from 'expo-location';

import { useDatabase } from '@nozbe/watermelondb/react';
import { useTheme } from '../context/ThemeContext';
import PrimaryButton from '../components/PrimaryButton';
import { createClientMutationId, getOrCreateDeviceId } from '../services/syncMeta';
import { fetchReporterSummaryApi, getAppSettingsApi, normalizePhoneNumberInput } from '../services/api';

export default function RescueIntakeScreen({ navigation }) {
  const database = useDatabase();
  const { colors, shared } = useTheme();

  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [reporterSummary, setReporterSummary] = useState(null);
  const [reporterLookupError, setReporterLookupError] = useState('');
  const [isLookingUpReporter, setIsLookingUpReporter] = useState(false);
  const [isReporterAnonymous, setIsReporterAnonymous] = useState(true);
  const [allowVideoUploads, setAllowVideoUploads] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Hardware State
  const cameraRef = useRef(null);
  const [photoUri, setPhotoUri] = useState(null);
  const [isVideoMode, setIsVideoMode] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [isTakingPhoto, setIsTakingPhoto] = useState(false); 
  const [recording, setRecording] = useState(null);
  const [audioUri, setAudioUri] = useState(null);
  const isRecordingLocked = useRef(false); 

  // Permissions
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [audioPermission, setAudioPermission] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        if (!cameraPermission?.granted) {
          await requestCameraPermission();
        }
        const audioReq = await Audio.requestPermissionsAsync();
        setAudioPermission(audioReq.status === 'granted');
      } catch (err) {
        console.error("Permission error:", err);
      }
    })();
  }, [cameraPermission?.granted, requestCameraPermission]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const settings = await getAppSettingsApi();
        if (mounted) {
          setAllowVideoUploads(!!settings?.allow_video_uploads);
          if (!settings?.allow_video_uploads) {
            setIsVideoMode(false);
          }
        }
      } catch (error) {
        console.error('Failed to load app settings:', error);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const runLookup = async () => {
      if (isReporterAnonymous) {
        setReporterSummary(null);
        setReporterLookupError('');
        return;
      }

      const normalizedPhone = normalizePhoneNumberInput(reporterPhone);

      if (!normalizedPhone) {
        setReporterSummary(null);
        setReporterLookupError('');
        return;
      }

      setIsLookingUpReporter(true);
      setReporterLookupError('');

      try {
        const summary = await fetchReporterSummaryApi(normalizedPhone);
        if (!cancelled) {
          setReporterSummary(summary);
        }
      } catch (error) {
        if (!cancelled) {
          if (error.message === 'Reporter not found.') {
            setReporterSummary(null);
            setReporterLookupError('');
          } else {
            setReporterSummary(null);
            setReporterLookupError(error.message || 'Unable to find existing reporter.');
          }
        }
      } finally {
        if (!cancelled) {
          setIsLookingUpReporter(false);
        }
      }
    };

    const timer = setTimeout(runLookup, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [reporterPhone, isReporterAnonymous]);

  const takePicture = async () => {
    if (cameraRef.current && !isTakingPhoto) {
      try {
        setIsTakingPhoto(true);
        const photo = await cameraRef.current.takePictureAsync();
        setPhotoUri(photo.uri);
      } catch (err) {
        console.error("Camera capture failed:", err);
      } finally {
        setIsTakingPhoto(false);
      }
    }
  };

  const toggleVideoRecording = async () => {
    if (!cameraRef.current || isTakingPhoto || isRecordingLocked.current) return;

    if (isRecordingVideo) {
      try {
        isRecordingLocked.current = true;
        setIsRecordingVideo(false);
        await cameraRef.current.stopRecording();
      } catch (err) {
        console.error('Failed to stop video recording:', err);
      } finally {
        isRecordingLocked.current = false;
      }
      return;
    }

    try {
      isRecordingLocked.current = true;
      setIsRecordingVideo(true);
      const video = await cameraRef.current.recordAsync();
      setPhotoUri(video?.uri || null);
      setIsVideoMode(true);
    } catch (err) {
      console.error('Failed to start video recording:', err);
    } finally {
      setIsRecordingVideo(false);
      isRecordingLocked.current = false;
    }
  };

  const startRecording = async () => {
    try {
      isRecordingLocked.current = true; 
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording: newRecording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      setRecording(newRecording);
    } catch (err) {
      console.error('Failed to start recording:', err);
    } finally {
      isRecordingLocked.current = false;
    }
  };

  const stopRecording = async () => {
    try {
      isRecordingLocked.current = true;
      const currentRecording = recording;
      setRecording(undefined); 
      await currentRecording.stopAndUnloadAsync();
      setAudioUri(currentRecording.getURI());
    } catch (err) {
      console.error('Failed to stop recording:', err);
    } finally {
      isRecordingLocked.current = false;
    }
  };

  const toggleRecording = () => {
    if (isRecordingLocked.current) return; 
    if (recording) stopRecording();
    else startRecording();
  };

  const discardMedia = () => {
    setPhotoUri(null);
    setAudioUri(null);
    setRecording(null);
    setIsRecordingVideo(false);
    setReporterName('');
    setReporterPhone('');
    setReporterSummary(null);
    setReporterLookupError('');
    setIsReporterAnonymous(true);
    setIsVideoMode(false);
    isRecordingLocked.current = false;
  };

  const handleSaveOffline = async () => {
    if (isTakingPhoto || recording) {
      Alert.alert("Wait", "Please finish capturing your media before saving!");
      return;
    }

    if (!photoUri) {
      Alert.alert("Missing Media", "You must capture at least one photo of the animal to proceed.");
      return;
    }

    if (!isReporterAnonymous) {
      const normalizedReporterPhone = normalizePhoneNumberInput(reporterPhone);
      if (!normalizedReporterPhone) {
        Alert.alert("Reporter Phone Required", "For identified Good Samaritan records, a valid phone number is required.");
        return;
      }
    }

    setIsSaving(true);

    try {
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const deviceId = await getOrCreateDeviceId();
      const clientMutationId = createClientMutationId();

      await database.write(async () => {
        const rescuesCollection = database.get('rescues');
        const normalizedReporterPhone = normalizePhoneNumberInput(reporterPhone);

        await rescuesCollection.create(rescue => {
          rescue.initialMediaUrl = photoUri;
          rescue.initialMediaIsVideo = isVideoMode;
          rescue.audioUrl = audioUri || null;
          rescue.pickupLat = location.coords.latitude;
          rescue.pickupLon = location.coords.longitude;
          rescue.pickupAccuracyM = location.coords.accuracy ?? null;
          rescue.pickupCapturedAt = Date.now();
          rescue.reporterName = isReporterAnonymous ? null : (reporterName.trim() !== '' ? reporterName : null);
          rescue.reporterPhone = isReporterAnonymous ? null : normalizedReporterPhone;
          rescue.reporterIsAnonymous = isReporterAnonymous;
          rescue.status = 'pending_sync';
          rescue.clientMutationId = clientMutationId;
          rescue.deviceId = deviceId;
          rescue.baseVersion = null;
          rescue.serverEncounterId = null;
          rescue.lastSyncError = null;
        });
      });

      Alert.alert("Success!", "Rescue record saved securely to offline storage.");
      discardMedia();

    } catch (error) {
      console.error("Failed to save locally:", error);
      Alert.alert("Database Error", "Could not save the record.");
    } finally {
      setIsSaving(false);
    }
  };

  if (cameraPermission === null || audioPermission === null) return <View style={[styles.center, { backgroundColor: colors.background }]}><ActivityIndicator size="large" color={colors.primary} /></View>;

  if (!cameraPermission.granted || !audioPermission) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.background, padding: 24 }]}> 
        <Ionicons name="lock-closed-outline" size={46} color={colors.textMuted} />
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 12 }}>Permissions Required</Text>
        <Text style={{ color: colors.textMuted, textAlign: 'center', marginTop: 8, marginBottom: 20 }}>
          Camera and microphone permission are required for field intake.
        </Text>
        <PrimaryButton
          title="Grant Permissions"
          onPress={async () => {
            await requestCameraPermission();
            const audioReq = await Audio.requestPermissionsAsync();
            setAudioPermission(audioReq.status === 'granted');
          }}
        />
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 14 }}>
          <Text style={{ color: colors.primary, fontWeight: '600' }}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={28} color={colors.primary} />
          </TouchableOpacity>
          <Text style={[shared.typography.title, { color: colors.text }]}>Hardware Intake</Text>
          <TouchableOpacity onPress={discardMedia} style={styles.backBtn}>
            <Ionicons name="refresh" size={24} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.cameraContainer}>
          {photoUri ? (
            isVideoMode ? (
              <View style={[styles.center, { flex: 1 }]}>
                <Ionicons name="videocam" size={44} color="#FFF" />
                <Text style={{ color: '#FFF', marginTop: 8, fontWeight: '600' }}>Video captured</Text>
              </View>
            ) : (
              <Image source={{ uri: photoUri }} style={styles.camera} />
            )
          ) : (
            <CameraView style={styles.camera} facing="back" ref={cameraRef}>
              <View style={styles.cameraUI}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <TouchableOpacity
                    style={[styles.modeBtn, { backgroundColor: !isVideoMode ? '#FFF' : 'rgba(255,255,255,0.35)' }]}
                    onPress={() => setIsVideoMode(false)}
                    disabled={isRecordingVideo}
                  >
                    <Text style={{ color: '#111827', fontWeight: '700' }}>Photo</Text>
                  </TouchableOpacity>
                  {allowVideoUploads ? (
                    <TouchableOpacity
                      style={[styles.modeBtn, { backgroundColor: isVideoMode ? '#FFF' : 'rgba(255,255,255,0.35)' }]}
                      onPress={() => setIsVideoMode(true)}
                      disabled={isRecordingVideo}
                    >
                      <Text style={{ color: '#111827', fontWeight: '700' }}>Video</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={[styles.modeBtn, { backgroundColor: 'rgba(255,255,255,0.35)' }]}>
                      <Text style={{ color: '#111827', fontWeight: '700', opacity: 0.65 }}>Video Off</Text>
                    </View>
                  )}
                </View>

                {isVideoMode ? (
                  <TouchableOpacity
                    style={[styles.captureBtn, isRecordingVideo && { backgroundColor: '#EF4444', borderColor: '#FCA5A5' }]}
                    onPress={toggleVideoRecording}
                    disabled={isTakingPhoto}
                  >
                    <Ionicons name={isRecordingVideo ? 'stop' : 'videocam'} size={30} color="#111827" />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={[styles.captureBtn, isTakingPhoto && { opacity: 0.5 }]} onPress={takePicture} disabled={isTakingPhoto}>
                    {isTakingPhoto ? <ActivityIndicator color="#111827" /> : <Ionicons name="camera" size={32} color="#111827" />}
                  </TouchableOpacity>
                )}
              </View>
            </CameraView>
          )}
        </View>

        <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          <View style={styles.audioBox}>
            {audioUri ? (
              <View style={[styles.audioSuccess, { backgroundColor: colors.surface }]}>
                <Ionicons name="checkmark-circle" size={32} color={colors.success} />
                <Text style={{ color: colors.text, fontSize: 18, marginLeft: 10, fontWeight: '600' }}>Audio Log Saved</Text>
              </View>
            ) : (
              <TouchableOpacity style={[styles.recordBtn, recording ? { backgroundColor: colors.primary } : { backgroundColor: colors.surface }]} onPress={toggleRecording}>
                <Ionicons name={recording ? "mic" : "mic-outline"} size={48} color={recording ? "#FFF" : colors.primary} />
                <Text style={{ color: recording ? "#FFF" : colors.textMuted, marginTop: 8, fontWeight: '500' }}>
                  {recording ? "Recording... Tap to Stop" : "Tap to Record Log"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.formSection}>
            <Text style={[shared.typography.title, { color: colors.text, marginBottom: 12 }]}>Good Samaritan</Text>
            <TouchableOpacity
              style={[styles.anonymousToggle, { borderColor: colors.border, backgroundColor: colors.surface }]}
              onPress={() => setIsReporterAnonymous(v => !v)}
            >
              <Ionicons name={isReporterAnonymous ? 'checkbox' : 'square-outline'} size={22} color={colors.primary} />
              <Text style={{ color: colors.text, marginLeft: 10, fontWeight: '600' }}>Keep reporter anonymous</Text>
            </TouchableOpacity>

            {!isReporterAnonymous && (
              <>
                <TextInput style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]} placeholder="Reporter Name (optional)" placeholderTextColor={colors.textMuted} value={reporterName} onChangeText={setReporterName} />
                <TextInput style={[styles.input, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]} placeholder="Phone Number (required)" placeholderTextColor={colors.textMuted} keyboardType="phone-pad" value={reporterPhone} onChangeText={setReporterPhone} />
              </>
            )}
            {isLookingUpReporter ? (
              <Text style={{ color: colors.textMuted, marginTop: -2, marginBottom: 10 }}>Checking existing reporter...</Text>
            ) : reporterSummary ? (
              <View style={[styles.reporterSummary, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>
                  Existing reporter found{reporterSummary.name ? `: ${reporterSummary.name}` : ''}
                </Text>
                <Text style={{ color: colors.textMuted, marginTop: 4 }}>
                  {reporterSummary.total_report_count} animal report{reporterSummary.total_report_count === 1 ? '' : 's'} already linked.
                </Text>
              </View>
            ) : reporterLookupError ? (
              <Text style={{ color: colors.textMuted, marginTop: -2, marginBottom: 10 }}>{reporterLookupError}</Text>
            ) : null}
          </View>

          <PrimaryButton 
            title={isSaving ? "Capturing Hardware Data..." : "Save Offline Record"} 
            onPress={handleSaveOffline} 
            disabled={isSaving || isTakingPhoto || !!recording || isRecordingVideo} 
          />

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn: { padding: 8 },
  cameraContainer: { height: 350, backgroundColor: '#000' }, 
  camera: { flex: 1 },
  cameraUI: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 20 },
  captureBtn: { backgroundColor: '#FFF', width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: '#D1D5DB' },
  scrollArea: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  audioBox: { justifyContent: 'center', alignItems: 'center', marginBottom: 30, marginTop: 10 },
  recordBtn: { width: 160, height: 160, borderRadius: 80, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 8 },
  audioSuccess: { flexDirection: 'row', alignItems: 'center', padding: 20, borderRadius: 12 },
  formSection: { marginBottom: 30 },
  anonymousToggle: { borderWidth: 1, borderRadius: 10, padding: 14, marginBottom: 12, flexDirection: 'row', alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: 8, padding: 16, fontSize: 16, marginBottom: 12 },
  reporterSummary: { borderWidth: 1, borderRadius: 10, padding: 14, marginTop: -2, marginBottom: 12 },
  modeBtn: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
});
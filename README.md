# ResQ360 - Field Ops (Mobile Application)

The frontend mobile interface for the ResQ360 animal rescue ecosystem. Built specifically for field volunteers, featuring an "Audio-First" interface, native hardware integrations, and offline-ready foundations.

## 🚀 Tech Stack
* **Framework:** React Native + Expo (SDK 54)
* **Navigation:** React Navigation (Native Stack)
* **Styling:** Custom Theme Context (Light/Dark Mode dynamic toggling)
* **Hardware Modules:** * `expo-camera`: For Visual ID photos.
  * `expo-av`: For Audio-First medical triage logs.
  * `expo-location`: For pinpoint territorial release coordinates.

## 🛠️ Local Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Set `EXPO_PUBLIC_API_BASE_URL` so mobile can reach backend from your device.

Example (PowerShell):
```powershell
$env:EXPO_PUBLIC_API_BASE_URL="http://192.168.X.X:5000/api"
```

Do not use `localhost` when testing on a physical device.

### 3. Start the Expo Server
Clear the cache to ensure a clean build, then start the server:

```bash
npx expo start -c
```

### 3.1 Build and install Android app (Windows-safe)
Use the wrapper script instead of raw `npx expo run:android`:

```bash
npm run android:dev
```

This script does three things automatically:
- Creates/refreshes Android native project (`expo prebuild --platform android`)
- Writes `android/local.properties` using your SDK path
- Uses a temporary short drive path mapping on Windows when project path is too long

If you still prefer manual flow:
```bash
npx expo prebuild --platform android
npm run android:prepare
npx expo run:android
```

### 4. Run on Device
Download the **Expo Go** app on your iOS or Android device. Scan the QR code generated in the terminal to launch the app.

### 🔒 Hardware Permissions & Flow
* **Intake Screen:** Requests Camera, Microphone, and Location permissions on mount.

* **Media Capture:** Implements a strict hardware lock (`isRecordingLocked`) to prevent `expo-av` race conditions on double-taps.

* **Data Sync:** Uploads media payload via `FormData` to the centralized Node.js/Cloudinary vault.

* **Good Samaritan Lookup:** Reporter phone numbers are normalized to digits only, and the intake screen checks whether the same person already has animal reports on file before saving a new rescue.

* **Intake Permission UX:** If camera/microphone permissions are denied, the intake screen now shows a recovery UI with a "Grant Permissions" action instead of a dead-end message.

* **Anonymous vs Identified Reporter:** Intake includes an anonymous toggle. If reporter is identified, phone number is required and deduped against existing reporter records.

* **Video Feature Flag:** Video capture is controlled by the backend `AppSettings.allow_video_uploads` value.

* **Auto-Sync:** Offline rescues sync automatically when connectivity returns. The manual sync button remains as a fallback.

* **Home Theme Toggle:** Dark/light mode is available from the Home screen as well as Login.

## Scripts

- `npm run android:dev` - Safe Android run workflow for Windows long paths + local.properties
- `npm run android:prepare` - Writes `android/local.properties` from Android SDK env
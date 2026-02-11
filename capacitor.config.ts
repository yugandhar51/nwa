import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nwa.management',
  appName: 'NWA Management System',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // --- WEBVIEW / ONLINE MODE SETTINGS ---
    // Uncomment the lines below to make the app load directly from a URL (PC or Website).
    // This allows "Instant Updates" without rebuilding the .apk.
    
    // url: "http://192.168.1.15:5173", // Replace with your PC's IP or Website URL
    // cleartext: true                  // Set to true if using http (local IP)
  }
};

export default config;
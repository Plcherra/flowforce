import type { CapacitorConfig } from "@capacitor/cli";
import {
  CAPACITOR_ALLOW_NAVIGATION,
  isCleartextCapacitorServer,
  resolveCapacitorServerUrl,
} from "./src/services/mobile/capacitorServerContract";

const serverUrl = resolveCapacitorServerUrl();

const config: CapacitorConfig = {
  appId: "com.flowforce.app",
  appName: "FlowForce",
  webDir: "mobile-shell",
  server: {
    url: serverUrl,
    cleartext: isCleartextCapacitorServer(serverUrl),
    allowNavigation: [...CAPACITOR_ALLOW_NAVIGATION],
    androidScheme: "https",
  },
  ios: {
    contentInset: "automatic",
    scrollEnabled: true,
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: "#ffffff",
      showSpinner: false,
    },
    StatusBar: {
      style: "LIGHT",
      backgroundColor: "#ffffff",
    },
  },
};

export default config;
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.aether.cop31',
  appName: 'AETHER',
  webDir: 'dist',
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#080c14',
    },
    Keyboard: {
      resize: 'body',
    },
  },
  android: {
    backgroundColor: '#080c14',
    allowMixedContent: false,
    captureInput: true,
  },
};

export default config;

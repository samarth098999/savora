import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.savora.aistories',
  appName: 'SAVORA',
  webDir: 'www',
  bundledWebRuntime: false,
  backgroundColor: '#0b0a10',
  android: {
    allowMixedContent: false
  }
};

export default config;

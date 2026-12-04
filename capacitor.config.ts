import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.veeruapp.employeecorner',
  appName: 'Employee Corner 2.0',
  webDir: 'public',
  server: {
    url: 'https://employeecorner.veeruapp.in',
    cleartext: false
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false
  }
};

export default config;

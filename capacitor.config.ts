import type { CapacitorConfig } from '@capacitor/cli';

/**
 * La app nativa carga la misma UI que apli-chats.web.app.
 * Así cualquier fix web (iconos, popups, etc.) se refleja en mobile
 * sin recompilar, salvo cambios de shell/permisos.
 */
const config: CapacitorConfig = {
  appId: 'com.apli.chat',
  appName: 'Apli Chat',
  webDir: 'scratch/prod_deploy_popups_url',
  server: {
    url: 'https://apli-chats.web.app',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
  },
  plugins: {
    GoogleAuth: {
      scopes: ['profile', 'email'],
      // Web Client ID (mismo que el login web / backend). El Client Android
      // (package + SHA-1) solo autoriza la app; el token se emite con este ID.
      serverClientId:
        '79455911942-hicgk1vs52vpcubqftlma8aeqnrl9i8k.apps.googleusercontent.com',
      forceCodeForRefreshToken: true,
    },
  },
};

export default config;

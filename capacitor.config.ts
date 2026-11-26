import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.estratego.movile',
  appName: 'EstrateGo Movile',
  webDir: 'dist/EstrateGo-Movile/browser',
  plugins: {
    /**
     * Las peticiones HTTP de la app (HttpClient de Angular) salen por la capa
     * nativa de Android/iOS en vez del WebView. Se mantiene activado porque la
     * app corre en el origen `https://localhost`, que NO está en el CORS del
     * backend (solo acepta `http://localhost:4200` y `http://127.0.0.1:4200`):
     * por la capa nativa no aplica CORS y el backend de Render recibe la
     * petición igual que desde Postman. En el navegador (`ng serve`, puerto
     * 4200) este plugin no actúa y el CORS sí aplica.
     */
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;

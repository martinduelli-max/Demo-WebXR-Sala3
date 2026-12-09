import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

/**
 * Igual que la Sala 1: WebXR exige HTTPS cuando el Quest entra por la IP de la LAN.
 * Para probar en el escritorio por http://localhost:  npm run dev:http
 */
export default defineConfig(({ mode }) => {
  const useHttps = mode !== 'http' && !process.env.NO_HTTPS;
  return {
    plugins: useHttps ? [basicSsl()] : [],
    server: {
      host: true,
      port: Number(process.env.PORT) || 5174, // la Sala 1 usa el 5173
      https: useHttps,
      // Que no se pueda bajar desde la red la sesión exportada ni el script del servidor.
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '*.zip', '*.ps1'] }
    }
  };
});

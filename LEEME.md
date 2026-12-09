# Demo WebXR · Sala 3 (primer pantallazo para el cliente)

Demo descartable, fuera de los paquetes de trabajo y del proyecto Unity. Muestra dos cosas de U3 §3.5 y §3.6:

- **Las luces de la cúpula.** Frente al visitante hay seis medallones de bronce en arco, a la altura del pecho, cada uno con un valor de Urquiza. Al tocar uno con la punta del dedo, una burbuja con luz del color del valor sale del medallón y sube a la cúpula en unos 5 segundos. Mientras sube se lee el valor y su frase. Al llegar hace una onda de luz y un sonido. La cúpula arranca con 160 burbujas simuladas de grupos anteriores. A los 3 segundos vuelven los medallones para elegir otra vez.
- **Los tres legados** (Constitución, Colegio del Uruguay y colonias): maquetas hechas en código sobre pedestales de mármol con placa de bronce, girando despacio en carrusel a 1,5 m al frente. El Colegio es un edificio neoclásico genérico, no el real. Arriba dice «Lo que quedó de Urquiza», y al mirar una maqueta aparece su frase. Los medallones aparecen a los 2 segundos, para ver primero los legados. Frases en `textos.json`, basadas en el documento técnico; a validar por el museo.

- **Firma de la Constitución** (`mesa.js`). El medallón «Constitución» abre una mesa con el documento en grande, tintero y pluma. Se agarra la pluma (pellizco, o gatillo/grip con mandos) y se firma solo dentro del recuadro. Al soltarla en el tintero, ya firmada, la luz sale del centro del documento. Con mouse: clic en la pluma, arrastrar en el recuadro, clic en el tintero. El preámbulo es el de 1853, a cotejar por el museo. PENDIENTE-CASCO: alcance de la mesa, agarre de la pluma y trazo.

Un solo usuario, sin red, sin persistencia. Al recargar la página se reinicia.

## Valores

Los seis valores y sus frases están en `textos.json`. Son un **borrador para la demo**, armado con una investigación con fechas y fuentes que está en la propuesta visual (tablero «Urquiza y sus valores»). El museo valida nombres y frases antes del estreno. Dos datos para confirmar con el museo:

- «Ni vencedores ni vencidos»: varias fuentes marcan que después de Caseros hubo represalias.
- «Laico y gratuito» del Colegio del Uruguay: sale de Wikipedia y de notas de divulgación.

## Cómo levantarla (igual que la Sala 1)

1. La PC y el Quest en la misma wifi.
2. En esta carpeta: `npm run dev` (si falta `node_modules`, antes `npm install`).
3. En el navegador del Quest abrir la dirección `Network: https://192.168.x.x:5174`, aceptar el aviso del certificado y tocar **Entrar en realidad mixta**.

En la PC sin casco: `npm run dev:http` y abrir `http://localhost:5174`. Con Vite, three.js sale de `node_modules` y el Quest no necesita internet.

### Alternativa sin Node

1. La PC y el Quest en la misma wifi.
2. En esta carpeta:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\servir.ps1
   ```
   Imprime la dirección, por ejemplo `https://192.168.1.8:8443`. La primera vez, Windows pregunta por el firewall: permitir en **redes privadas**. Si la wifi está marcada como pública en Windows, cambiarla a privada.
3. En el navegador del Quest, abrir esa dirección. Aparece "La conexión no es privada" (el certificado es autofirmado): **Avanzado > Continuar**.
4. Tocar **Entrar en realidad mixta**, dejar los mandos y usar las manos.

El Quest necesita internet: three.js se carga desde cdn.jsdelivr.net.

Sin casco: en la PC, `https://localhost:8443` (o `.\servir.ps1 -http -puerto 8080` y `http://localhost:8080`). Clic en un medallón para elegir; arrastrar el fondo para mirar alrededor.

### Opciones en la dirección

| Opción | Qué hace |
|---|---|
| `?estilo=luz` o `?estilo=constelacion` | Los otros dos estilos de esfera que se compararon. Por defecto, burbuja. |
| `?recorrido=firma` | Después de elegir aparece un papel para firmar con el dedo y un botón Soltar. Por defecto está apagado. |
| `?limpio` | Oculta la tarjeta de texto (para capturas). |
| `?vista=cupula`, `medallones`, `legados`, `subida`... | Cámaras fijas para capturas de pantalla. |

## Archivos

- `index.html`: toda la demo (three.js 0.170.0).
- `textos.json`: todo el texto que ve el visitante, incluidos los valores.
- `servir.ps1`: servidor HTTPS mínimo en PowerShell, con certificado autofirmado en `Cert:\CurrentUser\My` ("Urquiza Demo WebXR <ip>").

## PENDIENTE-CASCO: T-DEMO

Probado solo en el navegador de escritorio de la PC, y el servidor HTTPS solo con `curl` desde la misma PC. En un Quest 3S hay que verificar:

1. Abre por wifi en `https://<ip de la PC>:8443` y entra en realidad mixta: se ve la sala real, los tres legados en carrusel a 1,5 m al frente y las burbujas arriba.
2. Unos 40 cm debajo de los ojos aparece el arco de seis medallones, que se lee bien y queda al alcance de la mano sin estirar el brazo.
3. Con hand tracking aparece una lucecita en la punta de cada índice. Al acercarla a un medallón, el medallón se enciende. Al tocarlo, los medallones se van y la burbuja sale de ese medallón.
4. La burbuja sube a la cúpula en unos 5 s, dejando estela. Mientras sube se lee el valor y su frase, y al llegar hace la onda de luz y el sonido. A los 3 s vuelven los medallones.
5. Con mandos también anda: la lucecita aparece unos 7 cm delante del mando y se toca el medallón con ella.
6. Las burbujas y los halos se ven como brillo sobre la sala real, no como discos o círculos oscuros.
7. Va fluido (sin tirones) con la cúpula llena, también mirando hacia arriba y después de elegir varias veces seguidas.

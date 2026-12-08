# Cana-Data

Aplicación web para llevar el campo de caña de azúcar en Argentina: establecimientos, lotes, cañaverales, zafras y tareas con costo. Pensada para usarla en la computadora. También se puede instalar como PWA.

La licencia es [MIT](LICENSE). Autor: Fer del Pino. Podés usarla, copiarla y modificarla. Se ofrece tal cual, sin garantía y sin soporte comercial.

## Costo

La app no tiene servidor propio. Usa **Firebase en el plan Spark (gratis)**:

- Authentication (email y Google)
- Firestore (los datos de cada cuenta)
- Hosting (la página)

No actives el plan Blaze. Si el cupo gratis se llena, Firebase frena las lecturas. No empieza a cobrar. No uses Storage, Cloud Functions, Gemini ni Google Maps: esta app no los necesita. Los polígonos se guardan dentro de Firestore.

Cada persona que quiera su propia copia crea un proyecto Firebase gratis y pone sus claves en `.env`. Así el uso de uno no gasta el cupo de otro.

## Qué guarda

```
cuentas/{uid}
  ├── plantillasTareas
  └── productores/{empresa}
        └── establecimientos → lotes → cañaverales → zafras → tareas
```

Solo el dueño de la cuenta lee y escribe sus documentos.

En **Configuración → Descargar mis datos** se baja un JSON con toda la cuenta. Conviene guardarlo cada tanto.

## Usar el código

```bash
git clone https://github.com/Fer-del-Pino/cana-data.git
cd cana-data
npm install
cp .env.example .env
```

En [Firebase Console](https://console.firebase.google.com/) creá un proyecto y dejalo en Spark:

1. Authentication: Email/Password y, si querés, Google.
2. Firestore en modo producción.
3. En la configuración del proyecto, copiá los datos de la app web al `.env`.
4. Dominios autorizados de Auth: `localhost` y, al publicar, el dominio de Hosting.

```bash
npm run dev
npm run build
npx firebase-tools deploy --only hosting,firestore:rules
```

`.env` no se sube al repositorio.

## Desarrollo

Node.js 18 o más nuevo.

```bash
npm run dev
npm run build
npm test
```

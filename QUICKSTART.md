# 🚀 Inicio Rápido - Cana-Data PWA

## ⚡ Setup en 5 Minutos

### 1. Clonar e Instalar

```bash
# Clonar repositorio
git clone https://github.com/Fer-del-Pino/cana-data.git
cd cana-data

# Instalar dependencias
npm install
```

### 2. Configurar Firebase

#### Opción A: Firebase Real (Producción)

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/)
2. Habilita Authentication (Email + Google)
3. Crea base de datos Firestore
4. Habilita Storage
5. Copia credenciales:

```bash
cp .env.example .env
```

Edita `.env`:
```env
VITE_FIREBASE_API_KEY=tu-api-key-aqui
VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu-proyecto-id
VITE_FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```

6. Deploy de reglas:
```bash
firebase init
# Selecciona: Firestore, Storage, Hosting
firebase deploy --only firestore:rules,storage:rules
```

7. Poblar catálogos:
```bash
# Edita scripts/seedData.js con tu service account
node scripts/seedData.js
```

#### Opción B: Emuladores (Desarrollo)

```bash
# Terminal 1: Emuladores
firebase emulators:start

# Terminal 2: App
VITE_USE_EMULATORS=true npm run dev
```

### 3. Iniciar Desarrollo

```bash
npm run dev
```

Abre http://localhost:3000

### 4. Build para Producción

```bash
npm run build
npm run preview  # Verificar build
```

### 5. Deploy

```bash
# Firebase Hosting
firebase deploy

# O cualquier otro host estático (Netlify, Vercel, etc.)
```

## 📱 Probar PWA

### Desktop (Chrome/Edge)

1. Abre http://localhost:3000
2. Click en ⊕ en la barra de direcciones
3. "Instalar Cana-Data"

### Mobile (iOS/Android)

1. Abre la app en Safari/Chrome
2. Menú → "Agregar a pantalla de inicio"
3. Usa como app nativa

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Linter
npm run lint
```

## 🔑 Credenciales de Prueba

Si usas emuladores, crea un usuario:

- Autor: Fer del Pino
- Password: test123456

O usa Google Sign-In (funciona con emuladores).

## 📊 Datos de Ejemplo

Para crear datos de prueba:

1. Login en la app
2. Crea un lote de prueba
3. Agrega un cañaveral
4. Simula una zafra

O importa datos de ejemplo (próximamente).

## 🐛 Troubleshooting

### Error: "Firebase not initialized"
- Verifica que `.env` existe y tiene las credenciales correctas
- Restart del dev server después de cambiar `.env`

### Error: "Firestore offline persistence failed"
- Cierra otras pestañas de la app (solo 1 pestaña soporta persistencia)

### Error: "Service Worker registration failed"
- Usa HTTPS o localhost (no HTTP desde otra IP)

### Build fallido
```bash
# Limpia cache
rm -rf node_modules dist
npm install
npm run build
```

## 📚 Siguientes Pasos

- Lee [README.md](README.md) para documentación completa
- Lee [CONTRIBUTING.md](CONTRIBUTING.md) para contribuir
- Abre [Issues](https://github.com/Fer-del-Pino/cana-data/issues) para reportar bugs

---

**¿Dudas?** → [GitHub Issues](https://github.com/Fer-del-Pino/cana-data/issues)

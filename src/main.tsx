import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Verificar soporte de persistencia offline
if ('storage' in navigator && 'persist' in navigator.storage) {
  navigator.storage.persist().then((persistent) => {
    if (persistent) {
      console.log('✓ Almacenamiento persistente garantizado');
    } else {
      console.warn('⚠ Almacenamiento persistente no garantizado');
    }
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

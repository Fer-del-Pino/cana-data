import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { LogIn, Wheat, Chrome } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { validarLogin } from '../lib/validarLogin';

export const LoginScreen: React.FC = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const { user, loading, signIn, signInWithGoogle, register, error, clearError } = useAuth();

  const displayError = validationError || error;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingSpinner />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    const validacion = validarLogin(email, password, isRegister, nombre);
    if (!validacion.valido) {
      setValidationError(validacion.error);
      return;
    }
    setValidationError(null);

    try {
      if (isRegister) {
        await register(email.trim(), password, nombre.trim());
      } else {
        await signIn(email.trim(), password);
      }
    } catch {
      // Error ya manejado en AuthContext
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      // Error ya manejado en el hook
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      {/* Fondo con efecto de granos */}
      <div className="absolute inset-0 opacity-5 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZmlsdGVyIGlkPSJub2lzZSI+PGZlVHVyYnVsZW5jZSB0eXBlPSJmcmFjdGFsTm9pc2UiIGJhc2VGcmVxdWVuY3k9IjAuOSIgbnVtT2N0YXZlcz0iNCIvPjwvZmlsdGVyPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbHRlcj0idXJsKCNub2lzZSkiLz48L3N2Zz4=')]"></div>

      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-primary rounded-2xl mb-4 shadow-lg shadow-primary/20">
            <Wheat className="w-10 h-10 text-accent" strokeWidth={2.5} />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">
            Cana<span className="text-accent">-Data</span>
          </h1>
          <p className="text-gray-400 text-sm font-light">
            Gestión Profesional de Caña de Azúcar
          </p>
        </div>

        {/* Formulario */}
        <div className="bg-surface rounded-2xl p-8 shadow-2xl border border-gray-850 animate-slide-up">
          <h2 className="text-2xl font-semibold text-white mb-6">
            {isRegister ? 'Crear Cuenta' : 'Iniciar Sesión'}
          </h2>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {isRegister && (
              <div>
                <label htmlFor="nombre" className="block text-sm font-medium text-gray-300 mb-2">
                  Nombre Completo
                </label>
                <input
                  id="nombre"
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full px-4 py-3 bg-background border border-gray-850 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
                  placeholder="Juan Pérez"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                Correo Electrónico
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-background border border-gray-850 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
                placeholder="usuario@ejemplo.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-background border border-gray-850 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all"
                placeholder="••••••••"
              />
            </div>

            {displayError && (
              <div className="p-3 bg-danger/10 border border-danger/30 rounded-lg">
                <p className="text-danger text-sm">{displayError}</p>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-accent hover:bg-accent/90 text-gray-900 font-semibold py-3 px-4 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 shadow-lg hover:shadow-accent/30"
            >
              <LogIn className="w-5 h-5" />
              {isRegister ? 'Registrarse' : 'Iniciar Sesión'}
            </button>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-850"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-surface text-gray-400">o continuar con</span>
              </div>
            </div>

            <button
              onClick={handleGoogleSignIn}
              className="mt-4 w-full bg-white hover:bg-gray-100 text-gray-900 font-medium py-3 px-4 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 shadow-lg"
            >
              <Chrome className="w-5 h-5" />
              Google
            </button>
          </div>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                clearError();
                setValidationError(null);
                setIsRegister(!isRegister);
              }}
              className="text-accent hover:text-accent/80 text-sm font-medium transition-colors"
            >
              {isRegister 
                ? '¿Ya tienes cuenta? Inicia sesión' 
                : '¿No tienes cuenta? Regístrate'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-gray-500 text-xs">
          <p>Versión 1.0.0 • PWA con soporte sin conexión</p>
          <p className="mt-1">© 2026 Cana-Data. Todos los derechos reservados.</p>
        </div>
      </div>
    </div>
  );
};

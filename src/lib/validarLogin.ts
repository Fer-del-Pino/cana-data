import { mensajes } from './mensajes';

export interface ValidacionLogin {
  valido: boolean;
  error: string | null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarLogin(
  email: string,
  password: string,
  isRegister: boolean,
  nombre: string
): ValidacionLogin {
  if (!email.trim()) {
    return { valido: false, error: mensajes.auth.correoRequerido };
  }
  if (!EMAIL_RE.test(email.trim())) {
    return { valido: false, error: mensajes.auth.correoInvalido };
  }
  if (!password) {
    return { valido: false, error: mensajes.auth.contraseñaRequerida };
  }
  if (password.length < 6) {
    return { valido: false, error: mensajes.auth.contraseñaCorta };
  }
  if (isRegister && !nombre.trim()) {
    return { valido: false, error: mensajes.auth.nombreRequerido };
  }
  return { valido: true, error: null };
}
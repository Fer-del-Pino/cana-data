# Guía de Contribución a CañaGuard

¡Gracias por tu interés en contribuir a CañaGuard! Este documento te guiará para hacer contribuciones efectivas.

## 🤝 Código de Conducta

Nos comprometemos a mantener un ambiente inclusivo y respetuoso. Por favor:
- Sé amable y respetuoso con otros colaboradores
- Acepta críticas constructivas
- Enfócate en lo mejor para la comunidad
- Demuestra empatía hacia otros miembros

## 🚀 Cómo Contribuir

### Reportar Bugs

Si encuentras un bug, por favor crea un issue con:
- **Título descriptivo**: Resumen claro del problema
- **Pasos para reproducir**: Lista detallada de pasos
- **Comportamiento esperado vs actual**: Qué debería pasar y qué pasa
- **Screenshots**: Si aplica
- **Entorno**: Navegador, OS, versión de la app
- **Logs de consola**: Errores de JavaScript

### Sugerir Mejoras

Para nuevas features o mejoras:
- Abre un issue con la etiqueta "enhancement"
- Explica el caso de uso y beneficio
- Discute alternativas si las hay
- Proporciona mockups o ejemplos si es posible

### Pull Requests

1. **Fork el repositorio**
```bash
git clone https://github.com/tu-usuario/canaguard-pwa.git
cd canaguard-pwa
```

2. **Crea una rama de feature**
```bash
git checkout -b feature/mi-nueva-feature
```

3. **Haz tus cambios**
- Sigue las convenciones de código (ver más abajo)
- Agrega tests si es necesario
- Actualiza documentación si aplica

4. **Commit con mensaje descriptivo**
```bash
git commit -m "feat: agrega forecasting avanzado de TCH"
```

Usamos [Conventional Commits](https://www.conventionalcommits.org/):
- `feat:` Nueva funcionalidad
- `fix:` Corrección de bug
- `docs:` Solo documentación
- `style:` Formateo, punto y coma, etc.
- `refactor:` Refactorización de código
- `perf:` Mejora de performance
- `test:` Agrega o corrige tests
- `chore:` Mantenimiento general

5. **Push a tu fork**
```bash
git push origin feature/mi-nueva-feature
```

6. **Abre un Pull Request**
- Describe los cambios claramente
- Referencia issues relacionados
- Agrega screenshots/videos si es visual
- Espera review y feedback

## 📝 Convenciones de Código

### TypeScript

- **Tipado estricto**: Nunca uses `any`, define interfaces explícitas
- **Nombres descriptivos**: Variables y funciones en camelCase
- **Interfaces**: PascalCase, sin prefijo `I`
- **Constantes**: SCREAMING_SNAKE_CASE

```typescript
// ✓ Bien
interface Usuario {
  nombre: string;
  edad: number;
}

const calcularMargen = (ingresos: number, egresos: number): number => {
  return ingresos - egresos;
};

// ✗ Mal
interface IUsuario {  // No usar prefijo I
  nombre: any;  // No usar any
}

const x = (a, b) => a - b;  // Nombres no descriptivos
```

### React

- **Componentes funcionales**: Siempre usar hooks, no clases
- **Props**: Interface explícita con nombre `ComponentNameProps`
- **Hooks personalizados**: Prefijo `use`
- **Archivos**: PascalCase para componentes, camelCase para utils

```typescript
// ✓ Bien
interface ButtonProps {
  label: string;
  onClick: () => void;
}

export const Button: React.FC<ButtonProps> = ({ label, onClick }) => {
  return <button onClick={onClick}>{label}</button>;
};
```

### Estilos (Tailwind)

- **Orden de clases**: Layout → Espaciado → Tipografía → Colores → Estados
- **Responsividad**: Mobile-first con prefijos `md:`, `lg:`
- **Reutilización**: Usa `@apply` en CSS para clases repetitivas

```tsx
// ✓ Bien
<div className="flex items-center gap-4 p-6 text-lg font-semibold text-white bg-surface hover:bg-gray-850">
  ...
</div>

// ✗ Mal (orden confuso)
<div className="text-white hover:bg-gray-850 flex bg-surface gap-4 items-center p-6">
  ...
</div>
```

## 🧪 Testing

### Unit Tests (Jest)

```bash
npm run test
```

Estructura de tests:
```typescript
describe('simuladorService', () => {
  describe('calcularMargen', () => {
    it('debe calcular margen neto correctamente', () => {
      const resultado = calcularMargen(1000, 600);
      expect(resultado).toBe(400);
    });

    it('debe manejar egresos mayores a ingresos', () => {
      const resultado = calcularMargen(500, 800);
      expect(resultado).toBe(-300);
    });
  });
});
```

### E2E Tests (Cypress)

```bash
npm run test:e2e
```

## 📊 Performance

- **Lazy loading**: Usa `React.lazy()` para rutas y componentes pesados
- **Memoización**: `useMemo` y `useCallback` para cálculos costosos
- **Imágenes**: Optimiza y usa formatos modernos (WebP)
- **Bundle size**: Monitorea con `npm run build`

## 🔒 Seguridad

- **Nunca commits API keys**: Usa variables de entorno
- **Sanitiza inputs**: Valida datos de usuario
- **Firestore rules**: Siempre prueba reglas antes de deploy
- **Dependencias**: Mantén actualizadas con `npm audit`

## 📚 Documentación

Al agregar features:
- Actualiza README.md
- Comenta código complejo
- Agrega JSDoc para funciones públicas
- Actualiza tipos en `types.ts`

## ✅ Checklist Pre-PR

Antes de abrir un Pull Request, verifica:

- [ ] Código compila sin errores (`npm run build`)
- [ ] Tests pasan (`npm run test`)
- [ ] Linter pasa (`npm run lint`)
- [ ] Documentación actualizada
- [ ] Commits siguen Conventional Commits
- [ ] Screenshots agregados si hay cambios visuales
- [ ] Sin `console.log` olvidados
- [ ] Variables de entorno documentadas en `.env.example`

## 🎨 Diseño

Respeta la paleta prusiana:
- Background: `#0B0D10`
- Primary: `#002A5C`
- Accent: `#D4AF37`
- Success: `#238636`
- Danger: `#CF222E`

## 🐛 Debug

Para development con Firebase Emulators:
```bash
# Terminal 1
firebase emulators:start

# Terminal 2
VITE_USE_EMULATORS=true npm run dev
```

## 📞 Contacto

¿Dudas? Contacta a:
- Email: dev@canaguard.com
- Discord: [CañaGuard Devs](#)
- Issues: [GitHub Issues](https://github.com/tu-usuario/canaguard-pwa/issues)

---

¡Gracias por hacer CañaGuard mejor! 🌾

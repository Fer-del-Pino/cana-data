/** Mensajes de usuario en español — única fuente para errores y validaciones */

export const AUTH_ERRORS: Record<string, string> = {
  'auth/invalid-email': 'El correo electrónico no es válido.',
  'auth/user-disabled': 'Esta cuenta fue deshabilitada.',
  'auth/user-not-found': 'No existe una cuenta con ese correo.',
  'auth/wrong-password': 'Contraseña incorrecta.',
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/invalid-login-credentials': 'Correo o contraseña incorrectos.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese correo.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/missing-password': 'Ingresá tu contraseña.',
  'auth/missing-email': 'Ingresá tu correo electrónico.',
  'auth/too-many-requests': 'Demasiados intentos. Esperá unos minutos e intentá de nuevo.',
  'auth/popup-closed-by-user': 'Cerraste la ventana de Google antes de completar el acceso.',
  'auth/popup-blocked':
    'El navegador bloqueó la ventana de Google. Permití ventanas emergentes.',
  'auth/network-request-failed': 'Error de red. Verificá tu conexión a internet.',
  'auth/operation-not-allowed': 'Este método de acceso no está habilitado.',
  'auth/account-exists-with-different-credential':
    'Ya existe una cuenta con ese correo usando otro método de acceso.',
  'auth/requires-recent-login': 'Por seguridad, volvé a iniciar sesión e intentá de nuevo.',
};

export const mensajes = {
  empresa: {
    titulo: 'Empresas',
    subtitulo: 'Seleccioná o gestioná una empresa',
    crear: 'Crear empresa',
    nueva: 'Nueva empresa',
    editar: 'Editar empresa',
    sinEmpresas: 'No hay empresas',
    sinEmpresasDesc: 'Creá tu primera empresa para comenzar.',
    nombreLabel: 'Nombre de la empresa',
    nombrePlaceholder: 'Ej. AgroCaña S.A.',
    volverEmpresas: 'Volver a empresas',
    volverEmpresa: 'Volver a la empresa',
    fallbackNombre: 'Empresa',
    configurando: (nombre: string) => `Configurando: ${nombre}`,
    estructuraSubtitulo: 'Estructura de datos',
    errorCrear: 'Error al crear la empresa.',
    noEncontrada: 'Empresa no encontrada.',
    guia: {
      titulo: 'Guía de Cana Data',
      subtitulo: 'Repasá cómo está organizada la app',
      botonSidebar: 'Guía',
      botonRecorrer: 'Recorrer la guía',
      banner: (nombre: string) => `Guía · ${nombre}`,
      bannerDesc:
        'Conocé la estructura de datos y las zafras. Podés volver acá cuando quieras.',
      pasoEstructuraOpcional: 'Opcional: importá o actualizá establecimientos y lotes.',
      pasoCañaveralesOpcional: 'Opcional: importá o actualizá cañaverales.',
      finTitulo: '¡Ya conocés la casa!',
      finDesc:
        'Podés seguir trabajando en estructura, zafras y tareas. Esta guía siempre está disponible desde el menú.',
      volverEstructura: 'Volver a la estructura',
    },
  },
  gestionZafra: {
    titulo: 'Gestión de zafra',
    subtitulo: 'Elegí cómo se abren y cierran las zafras en esta empresa',
    manualTitulo: 'Manual',
    manualDesc: 'Abrís y cerrás cada zafra vos mismo, como hasta ahora.',
    cosechaTitulo: 'Al cosechar',
    cosechaDesc:
      'Cuando marcás la tarea de cosecha como ejecutada, cargás el rendimiento y el sistema cierra la zafra y abre la siguiente.',
    fechaTitulo: 'Por fecha fija',
    fechaDesc:
      'En el mes y día que elijas (ej. 1 de septiembre), se abre automáticamente la zafra que corresponda a cada cañaveral.',
    abrirSiguiente: 'Abrir automáticamente la zafra siguiente al cerrar',
    previewFecha: (texto: string) => `Se abrirán zafras ${texto} (si no hay otra zafra abierta).`,
    guardado: 'Configuración guardada.',
    errorGuardar: 'Error al guardar la configuración.',
    badgeCosecha: 'Zafras automáticas al cosechar',
    badgeFecha: 'Zafras automáticas por fecha',
    pendientesAuto:
      'Con gestión automática, las zafras pendientes se abrirán solas cuando corresponda.',
    sinEmpresaActiva: 'Seleccioná una empresa en el menú lateral para configurar sus zafras.',
    zafraCerradaAbierta: 'Zafra cerrada. Se abrió la zafra del período siguiente.',
    zafraCerradaSola: 'Zafra cerrada correctamente.',
  },
  gestionEconomica: {
    titulo: 'Gestión económica',
    subtitulo: 'Costos, márgenes y el simulador de rentabilidad',
    cardDesc:
      'Activá precios y costos en toda la app, y usá CanaROI (nuestro simulador especializado). Si está apagado, solo gestionás el campo sin precios.',
    toggleLabel: 'Usar gestión económica',
    toggleDescOn:
      'Se ven costos en tareas y zafras, precio al cerrar, y CanaROI en el menú.',
    toggleDescOff:
      'Solo campo: tareas y zafras sin precios. Al cerrar pedimos TCH, toneladas y bolsas (sin precio).',
    amortTitulo: 'Cómo repartir el costo de implantación',
    amortPorAños: 'En una cantidad de años',
    amortPorAñosDesc:
      'Dividís la inversión en N años (ej. 5). Se aplica de Planta a Soca 4; después ya no se descuenta.',
    amortPorZafras: 'Entre las zafras cerradas',
    amortPorZafrasDesc: 'Cada zafra cerrada se lleva una parte igual del total de implantación.',
    añosLabel: 'Cantidad de años',
    añosHint: 'Lo habitual es 5. Podés poner 7 u otro valor.',
    canaroiTitulo: 'CanaROI',
    canaroiDesc:
      'Nuestro simulador especializado de rentabilidad: ingresos (TCH, trash, rto. fabril, participación) y egresos (manejo, cosecha, flete, arriendo, amortización).',
    guardado: 'Listo. Configuración guardada.',
    errorGuardar: 'No se pudo guardar. Intentá de nuevo.',
    sinEmpresaActiva: 'Seleccioná una empresa en el menú para configurar esto.',
    irCanaroi: 'Abrir CanaROI',
    volverConfig: 'Volver a configuración',
  },
  cañaveral: {
    sinCañaverales: 'No hay cañaverales. Creá uno o importá desde Excel.',
    sinLotes: 'Necesitás al menos un lote antes de crear cañaverales.',
    seleccionarLote: 'Seleccioná un lote para continuar.',
    creadoTitulo: 'Cañaveral creado',
    creadoDesc: (nombre: string) => `${nombre} quedó registrado correctamente.`,
    crearOtro: 'Crear otro en el mismo lote',
  },
  tareas: {
    gestionarSidebar: 'Gestionar tareas',
    /** Botón dentro de Gestionar tareas (no en el menú lateral) */
    crearEnCentro: 'Nueva tarea',
    gestionarTitulo: 'Gestionar tareas',
    gestionarSubtitulo: 'Listá, filtrá y cambiá el estado de las tareas',
    crearTitulo: 'Nueva tarea',
    ordenesSidebar: 'Órdenes de trabajo',
    elegirTipo: '¿Qué tipo de tarea querés crear?',
    zafraCard: 'Tarea de zafra',
    zafraCardDesc: 'Labores de campaña dentro de una zafra abierta',
    cañaveralCard: 'Tarea de cañaveral',
    cañaveralCardDesc: 'Plantación o preparación de suelo (no va en la zafra)',
    guiaTitulo: 'Dónde registrar cada labor',
    mostrarGuia: '¿Cómo funcionan las tareas?',
    ordenesTitulo: 'Órdenes de trabajo',
    ordenesDesc:
      'Agrupan la misma labor de zafra en varios lotes o cañaverales. Usalas cuando un contratista hace el mismo trabajo en más de un lugar.',
    zafraTitulo: 'Tareas de zafra',
    zafraDesc:
      'Se cargan dentro de una zafra abierta. Registran costos de campaña (labores, insumos, cosecha). Podés usar plantillas.',
    cañaveralTitulo: 'Tareas de cañaveral',
    cañaveralDesc:
      'Operaciones a nivel cañaveral, como plantación o preparación de suelo. No pertenecen a una zafra.',
    plantillasNota:
      'Las plantillas de Configuración son modelos reutilizables solo para tareas de zafra.',
    irPlantillas: 'Ver plantillas de tareas →',
    configIntro:
      'Las plantillas son modelos de labores de campaña. Se usan al crear tareas de zafra, no de cañaveral.',
    plantillasIntro:
      'Cada plantilla define insumos y costos por hectárea. Al crear una tarea de zafra podés elegir una plantilla y ajustar la superficie.',
  },
  auth: {
    correoRequerido: 'Ingresá tu correo electrónico.',
    correoInvalido: 'El correo no tiene un formato válido.',
    contraseñaRequerida: 'Ingresá tu contraseña.',
    contraseñaCorta: 'La contraseña debe tener al menos 6 caracteres.',
    nombreRequerido: 'Ingresá tu nombre.',
    errorGenerico: 'No se pudo completar el acceso. Intentá de nuevo.',
    usuarioNoEncontrado: 'Usuario no encontrado. Volvé a iniciar sesión.',
  },
  validacion: {
    superficieInvalida:
      'Falta la superficie: ingresá un número mayor a 0 (hectáreas del cañaveral o de la labor).',
    nombreRequerido: 'Falta el nombre: escribí un nombre para la tarea.',
    nombrePlantillaRequerido: 'Falta el nombre: escribí un nombre para la plantilla.',
    plantillaRequerida:
      'Falta la plantilla: elegí una de la lista o pasá a modo manual para cargar la tarea sin plantilla.',
    tipoTareaRequerido: 'Falta el tipo de tarea: elegí preparación de suelo o plantación.',
    cañaveralRequerido: 'Falta el cañaveral: seleccioná uno de la lista para continuar.',
    zafraRequerida: 'Falta la zafra: seleccioná una zafra abierta para continuar.',
    rendimientoInvalido:
      'Faltan datos de rendimiento: completá TCH, toneladas, bolsas y precio con valores válidos (mayores o iguales a 0).',
    confirmarVolverPlan: '¿Volver a planificación? La tarea pasará a estado “en plan”.',
    confirmarDesactivarPlantilla: '¿Desactivar esta plantilla? No se borrará; dejará de aparecer al crear tareas.',
  },
  negocio: {
    loteNoEncontrado: 'Lote no encontrado.',
    cañaveralNoEncontrado: 'Cañaveral no encontrado.',
    zafraNoEncontrada: 'Zafra no encontrada.',
    zafraPeriodoDuplicado: (periodo: string) =>
      `Ya existe una zafra para el período ${periodo}.`,
    zafraAbiertaBloquea: 'Cerrá la zafra abierta antes de abrir otra.',
    tareaNoEncontrada: 'Tarea no encontrada.',
    plantillaNoEncontrada: 'Plantilla no encontrada.',
    transicionInvalida: (desde: string, hacia: string) =>
      `No se puede cambiar de ${desde} a ${hacia}.`,
    superficieExcedeLote: (total: number, lote: number) =>
      `La superficie total de cañaverales (${total.toFixed(2)} ha) supera la del lote (${lote.toFixed(2)} ha).`,
    edadNoEditable:
      'La edad del cañaveral no se edita manualmente. Se calcula desde la plantación y avanza al cerrar cada zafra.',
    plantacionNoEditableConZafras:
      'No se puede cambiar la fecha de plantación si el cañaveral ya tiene zafras en Cana Data.',
    edadDesincronizada: (esperada: string, actual: string) =>
      `La edad del cañaveral está desincronizada. Debería ser ${esperada}, pero figura ${actual}. Revisá la plantación y las zafras cerradas.`,
    zafraPeriodoIncorrecto: (esperado: string, recibido: string) =>
      `El período de zafra debe ser ${esperado} (1 zafra por año desde la plantación, contando ciclos previos a Cana Data). Recibido: ${recibido}.`,
    edadSincronizada: (label: string) =>
      `Edad actualizada a ${label} según plantación y zafras en Cana Data.`,
    edadNoReparable:
      'No se pudo sincronizar la edad: revisá la fecha de plantación y el historial de zafras.',
  },
  archivos: {
    poligonoInvalido: 'El archivo debe contener un polígono GeoJSON válido.',
    kmzSinKml: 'El archivo KMZ no contiene un KML válido.',
    kmzSinCoordenadas: 'No se encontraron coordenadas en el archivo.',
    formatoNoSoportado: 'Formato no soportado. Usá un archivo .geojson o .kmz.',
  },
  generico: {
    errorDesconocido: 'Ocurrió un error inesperado. Intentá de nuevo.',
    errorCargar: 'Error al cargar los datos.',
    errorGuardar: 'Error al guardar.',
    errorCrear: 'Error al crear.',
  },
  pantallas: {
    errorCargarEstablecimientos: 'Error al cargar establecimientos.',
    errorCrearEstablecimiento: 'Error al crear el establecimiento.',
    errorCrearLote: 'Error al crear el lote.',
    errorCargarLote: 'Error al cargar el lote.',
    errorLeerArchivo: 'Error al leer el archivo.',
    errorCrearCañaveral: 'Error al crear el cañaveral.',
    errorCargarCañaveral: 'Error al cargar el cañaveral.',
    errorAbrirZafra: 'Error al abrir la zafra.',
    errorCerrarZafra: 'Error al cerrar la zafra.',
    errorCargarZafra: 'Error al cargar la zafra.',
    errorCargarZafras: 'Error al cargar las zafras.',
    errorCrearProductor: 'Error al crear la empresa.',
    errorCrearTarea: 'Error al crear la tarea.',
    errorCambiarEstado: 'Error al cambiar el estado de la tarea.',
    errorCargarPlantillas: 'Error al cargar las plantillas.',
    errorGuardar: 'Error al guardar.',
    errorSimulador: 'Error al calcular el simulador.',
    errorCompararEscenarios: 'Error al comparar escenarios.',
  },
} as const;

const MENSAJES_TECNICOS_EN =
  /firebase|firestore|setdoc|getdoc|undefined|function|permission|network error|failed to fetch/i;

export function mensajeError(err: unknown, fallback: string): string {
  const code = (err as { code?: string })?.code;
  if (code && AUTH_ERRORS[code]) {
    return AUTH_ERRORS[code];
  }

  if (err instanceof Error) {
    const msg = err.message.trim();
    if (msg && !MENSAJES_TECNICOS_EN.test(msg)) {
      return msg;
    }
  }

  return fallback;
}

export function getAuthErrorMessage(err: unknown): string {
  return mensajeError(err, mensajes.auth.errorGenerico);
}
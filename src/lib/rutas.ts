export const rutas = {
  productores: () => '/productores',
  productorNuevo: () => '/productores/nuevo',
  productorEditar: (prodId: string) => `/productores/${prodId}/editar`,
  productorEstructura: (prodId: string) => `/productor/${prodId}/estructura`,
  establecimientosLista: (prodId: string) => `/productor/${prodId}/estructura/establecimientos`,
  establecimientoEstructura: (prodId: string, estId: string) =>
    `/productor/${prodId}/estructura/establecimientos/${estId}`,
  establecimientoEditar: (prodId: string, estId: string) =>
    `/productor/${prodId}/establecimientos/${estId}/editar`,
  lotesLista: (prodId: string) => `/productor/${prodId}/estructura/lotes`,
  /**
   * Cañaverales viven SOLO bajo estructura/canaverales
   * (mismo prefijo que la lista → evita redirecciones al resumen).
   */
  cañaveralesLista: (prodId: string) => `/productor/${prodId}/estructura/canaverales`,
  cañaveralNuevoDirecto: (prodId: string) => `/productor/${prodId}/estructura/canaverales/nuevo`,
  cañaveralNuevo: (prodId: string, estId: string, loteId: string) =>
    `/productor/${prodId}/estructura/canaverales/nuevo?est=${estId}&lote=${loteId}`,
  cañaveral: (prodId: string, estId: string, loteId: string, cañaveralId: string) =>
    `/productor/${prodId}/estructura/canaverales/${estId}/${loteId}/${cañaveralId}`,
  cañaveralEditar: (prodId: string, estId: string, loteId: string, cañaveralId: string) =>
    `/productor/${prodId}/estructura/canaverales/${estId}/${loteId}/${cañaveralId}/editar`,
  importarEstructura: (prodId: string) => `/productor/${prodId}/estructura/importar`,
  importarCañaverales: (prodId: string) => `/productor/${prodId}/estructura/importar-cañaverales`,
  papelera: (prodId: string) => `/productor/${prodId}/estructura/papelera`,
  historialCambios: (prodId: string) => `/productor/${prodId}/estructura/historial`,
  loteEditar: (prodId: string, estId: string, loteId: string) =>
    `/productor/${prodId}/lote/${estId}/${loteId}/editar`,
  configurarEmpresa: (prodId: string) => `/productor/${prodId}/configurar`,
  guiaEmpresa: (prodId: string) => `/productor/${prodId}/guia`,
  inicio: (prodId: string) => `/productor/${prodId}`,
  lotes: (prodId: string) => `/productor/${prodId}#lotes`,
  establecimientoNuevo: (prodId: string) => `/productor/${prodId}/establecimiento/nuevo`,
  loteNuevo: (prodId: string) => `/productor/${prodId}/lotes/nuevo`,
  lote: (prodId: string, estId: string, loteId: string) =>
    `/productor/${prodId}/lote/${estId}/${loteId}`,
  zafras: (prodId: string) => `/productor/${prodId}/zafras`,
  zafra: (
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string
  ) => `/productor/${prodId}/zafra/${estId}/${loteId}/${cañaveralId}/${zafraId}`,
  tareaNueva: (
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string,
    modo: 'plantilla' | 'manual' = 'plantilla'
  ) =>
    `/productor/${prodId}/zafra/${estId}/${loteId}/${cañaveralId}/${zafraId}/tarea/nueva?modo=${modo}`,
  tarea: (
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string,
    tareaId: string
  ) =>
    `/productor/${prodId}/zafra/${estId}/${loteId}/${cañaveralId}/${zafraId}/tarea/${tareaId}`,
  tareasCentro: (prodId: string) => `/productor/${prodId}/tareas`,
  ordenesTrabajo: (prodId: string) => `/productor/${prodId}/tareas/ordenes`,
  ordenTrabajoNueva: (prodId: string) => `/productor/${prodId}/tareas/ordenes/nueva`,
  ordenTrabajo: (prodId: string, otId: string) =>
    `/productor/${prodId}/tareas/ordenes/${otId}`,
  tareasCañaveralLista: (prodId: string) => `/productor/${prodId}/tareas/canaveral`,
  tareasZafraLista: (prodId: string) => `/productor/${prodId}/tareas/zafra`,
  datosProductor: (prodId: string) => `/productor/${prodId}/datos`,
  tareaCañaveralSeleccionar: (prodId: string) => `/productor/${prodId}/tareas/canaveral/nueva`,
  tareaCañaveralNueva: (
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string
  ) =>
    `/productor/${prodId}/estructura/canaverales/${estId}/${loteId}/${cañaveralId}/tarea/nueva`,
  tareaCañaveral: (
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    tareaId: string
  ) =>
    `/productor/${prodId}/estructura/canaverales/${estId}/${loteId}/${cañaveralId}/tarea/${tareaId}`,
  simuladorZafra: (
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string
  ) =>
    `/productor/${prodId}/zafra/${estId}/${loteId}/${cañaveralId}/${zafraId}/simulador`,
  tareaZafraSeleccionar: (prodId: string) => `/productor/${prodId}/tareas/zafra/nueva`,
  configuracion: () => '/configuracion',
  plantillas: () => '/configuracion/tareas',
  gestionZafra: (prodId: string) => `/productor/${prodId}/gestion-zafra`,
  gestionEconomica: (prodId: string) => `/productor/${prodId}/gestion-economica`,
  canaroi: (prodId: string) => `/productor/${prodId}/canaroi`,
  canaroiZafra: (
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string
  ) =>
    `/productor/${prodId}/canaroi?est=${estId}&lote=${loteId}&canaveral=${cañaveralId}&zafra=${zafraId}`,
  /** El mapa está en el resumen; mantenemos la ruta por compatibilidad */
  mapas: (prodId: string) => `/productor/${prodId}`,
};

/** Rutas de estructura que no requieren establecimiento previo */
export const rutasEstructuraSinOnboarding = (prodId: string): string[] => [
  rutas.configurarEmpresa(prodId),
  rutas.guiaEmpresa(prodId),
  rutas.productorEstructura(prodId),
  rutas.establecimientosLista(prodId),
  rutas.lotesLista(prodId),
  rutas.cañaveralesLista(prodId),
  rutas.importarEstructura(prodId),
  rutas.importarCañaverales(prodId),
  rutas.papelera(prodId),
  rutas.historialCambios(prodId),
  rutas.establecimientoNuevo(prodId),
  rutas.gestionZafra(prodId),
  rutas.cañaveralNuevoDirecto(prodId),
  rutas.mapas(prodId),
];
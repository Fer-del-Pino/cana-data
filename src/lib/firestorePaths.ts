/** Paths v2: cuenta → productor (negocio) → establecimiento → lote → cañaveral → zafra */
export const paths = {
  cuenta: (uid: string) => `cuentas/${uid}`,
  productores: (uid: string) => `cuentas/${uid}/productores`,
  productor: (uid: string, prodId: string) => `cuentas/${uid}/productores/${prodId}`,
  auditoria: (uid: string, prodId: string) =>
    `cuentas/${uid}/productores/${prodId}/auditoria`,
  auditoriaItem: (uid: string, prodId: string, logId: string) =>
    `cuentas/${uid}/productores/${prodId}/auditoria/${logId}`,
  plantillasTareas: (uid: string) => `cuentas/${uid}/plantillasTareas`,
  plantillaTarea: (uid: string, id: string) => `cuentas/${uid}/plantillasTareas/${id}`,
  /** Órdenes de trabajo (agrupador de tareas de zafra multilote) */
  ordenesTrabajo: (uid: string, prodId: string) =>
    `cuentas/${uid}/productores/${prodId}/ordenesTrabajo`,
  ordenTrabajo: (uid: string, prodId: string, otId: string) =>
    `cuentas/${uid}/productores/${prodId}/ordenesTrabajo/${otId}`,
  ordenTrabajoLineas: (uid: string, prodId: string, otId: string) =>
    `cuentas/${uid}/productores/${prodId}/ordenesTrabajo/${otId}/lineas`,
  ordenTrabajoLinea: (uid: string, prodId: string, otId: string, lineaId: string) =>
    `cuentas/${uid}/productores/${prodId}/ordenesTrabajo/${otId}/lineas/${lineaId}`,
  establecimientos: (uid: string, prodId: string) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos`,
  establecimiento: (uid: string, prodId: string, estId: string) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos/${estId}`,
  lotes: (uid: string, prodId: string, estId: string) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos/${estId}/lotes`,
  lote: (uid: string, prodId: string, estId: string, loteId: string) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos/${estId}/lotes/${loteId}`,
  cañaverales: (uid: string, prodId: string, estId: string, loteId: string) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos/${estId}/lotes/${loteId}/cañaverales`,
  cañaveral: (uid: string, prodId: string, estId: string, loteId: string, cañaveralId: string) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos/${estId}/lotes/${loteId}/cañaverales/${cañaveralId}`,
  tareasCañaveral: (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string
  ) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos/${estId}/lotes/${loteId}/cañaverales/${cañaveralId}/tareasCañaveral`,
  tareaCañaveral: (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    tareaId: string
  ) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos/${estId}/lotes/${loteId}/cañaverales/${cañaveralId}/tareasCañaveral/${tareaId}`,
  zafrias: (uid: string, prodId: string, estId: string, loteId: string, cañaveralId: string) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos/${estId}/lotes/${loteId}/cañaverales/${cañaveralId}/zafrias`,
  zafra: (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string
  ) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos/${estId}/lotes/${loteId}/cañaverales/${cañaveralId}/zafrias/${zafraId}`,
  tareas: (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string
  ) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos/${estId}/lotes/${loteId}/cañaverales/${cañaveralId}/zafrias/${zafraId}/tareas`,
  tarea: (
    uid: string,
    prodId: string,
    estId: string,
    loteId: string,
    cañaveralId: string,
    zafraId: string,
    tareaId: string
  ) =>
    `cuentas/${uid}/productores/${prodId}/establecimientos/${estId}/lotes/${loteId}/cañaverales/${cañaveralId}/zafrias/${zafraId}/tareas/${tareaId}`,
  /** Simulaciones CanaROI guardadas (por empresa) */
  simulacionesCanaroi: (uid: string, prodId: string) =>
    `cuentas/${uid}/productores/${prodId}/simulacionesCanaroi`,
  simulacionCanaroi: (uid: string, prodId: string, simId: string) =>
    `cuentas/${uid}/productores/${prodId}/simulacionesCanaroi/${simId}`,
};

export interface LotePathParams {
  estId: string;
  loteId: string;
}

export interface CañaveralPathParams extends LotePathParams {
  cañaveralId: string;
}

export interface ZafraPathParams extends CañaveralPathParams {
  zafraId: string;
}
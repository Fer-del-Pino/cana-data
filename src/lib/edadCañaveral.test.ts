import {
  ciclosEfectivos,
  ciclosPreviosDesdePlantacion,
  edadDesdeCiclosEfectivos,
  getPeriodoDesdeFecha,
  periodoZafraEsperado,
  resolverCiclosPrevios,
  validarCoherenciaEdad,
} from './edadCañaveral';

describe('edadCañaveral – plantaciones históricas', () => {
  test('plantación 1/7/2024 con ref 1/7/2026 → 2 ciclos previos (Soca 2)', () => {
    const plantacion = new Date(2024, 6, 1); // 1 jul 2024
    const refPeriodo = getPeriodoDesdeFecha(new Date(2026, 6, 1)); // 2026/27
    expect(refPeriodo).toBe('2026/27');
    expect(getPeriodoDesdeFecha(plantacion)).toBe('2024/25');

    const previos = ciclosPreviosDesdePlantacion(plantacion, refPeriodo);
    expect(previos).toBe(2);
    expect(edadDesdeCiclosEfectivos(previos, 0)).toBe('SOCA_2');
    expect(periodoZafraEsperado(plantacion, previos)).toBe('2026/27');
  });

  test('plantación en período actual → Planta y período a abrir = actual', () => {
    const plantacion = new Date(2026, 6, 1);
    const ref = getPeriodoDesdeFecha(plantacion);
    const previos = ciclosPreviosDesdePlantacion(plantacion, ref);
    expect(previos).toBe(0);
    expect(edadDesdeCiclosEfectivos(previos, 0)).toBe('PLANTA');
    expect(periodoZafraEsperado(plantacion, 0)).toBe(ref);
  });

  test('previos=2 + cerrar 1 zafra en app → Soca 3 y próximo período 2027/28', () => {
    const plantacion = new Date(2024, 6, 1);
    const previos = 2;
    const cerradas = 1;
    expect(ciclosEfectivos(previos, cerradas)).toBe(3);
    expect(edadDesdeCiclosEfectivos(previos, cerradas)).toBe('SOCA_3');
    expect(periodoZafraEsperado(plantacion, previos + cerradas)).toBe('2027/28');
  });

  test('ciclo nativo: 0 previos, cerrar 1 → Soca 1', () => {
    expect(edadDesdeCiclosEfectivos(0, 0)).toBe('PLANTA');
    expect(edadDesdeCiclosEfectivos(0, 1)).toBe('SOCA_1');
  });

  test('resolverCiclosPrevios legacy: edad SOCA_2 sin campo y 0 cerradas → 2', () => {
    expect(resolverCiclosPrevios({ edad: 'SOCA_2' }, 0)).toBe(2);
    expect(resolverCiclosPrevios({ edad: 'PLANTA' }, 0)).toBe(0);
    expect(resolverCiclosPrevios({ edad: 'SOCA_1', ciclosPrevios: 0 }, 1)).toBe(0);
  });

  test('validarCoherencia: alta histórica coherente', () => {
    const err = validarCoherenciaEdad({
      fechaPlantacion: new Date(2024, 6, 1),
      edad: 'SOCA_2',
      ciclosPrevios: 2,
      cerradasEnApp: 0,
      periodoReferencia: '2026/27',
      exigirCoherenciaPlantacion: true,
    });
    expect(err).toBeNull();
  });

  test('validarCoherencia: post-cierre mid-season no exige diff(plant, hoy) === edad', () => {
    // Tras cerrar 2026/27 con previos=2: edad SOCA_3, período calendario sigue 2026/27
    const err = validarCoherenciaEdad({
      fechaPlantacion: new Date(2024, 6, 1),
      edad: 'SOCA_3',
      ciclosPrevios: 2,
      cerradasEnApp: 1,
      // sin periodoReferencia ni exigirCoherenciaPlantacion
    });
    expect(err).toBeNull();
  });

  test('validarCoherencia: abrir zafra con período incorrecto falla', () => {
    const err = validarCoherenciaEdad({
      fechaPlantacion: new Date(2024, 6, 1),
      edad: 'SOCA_2',
      ciclosPrevios: 2,
      cerradasEnApp: 0,
      periodoReferencia: '2024/25',
    });
    expect(err).not.toBeNull();
  });
});

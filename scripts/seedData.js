/**
 * Script para poblar catálogos iniciales de CañaGuard
 * Ejecutar: node scripts/seedData.js
 * 
 * Requiere: Firebase Admin SDK configurado
 */

import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

// Configurar Firebase Admin (reemplazar con tu service account)
// const serviceAccount = require('./path-to-serviceAccountKey.json');

// initializeApp({
//   credential: cert(serviceAccount)
// });

const db = getFirestore();

// ============ INSUMOS ============

const insumosData = [
  // Herbicidas
  {
    marca: 'Convey',
    categoria: 'HERBICIDAS',
    laboratorio: 'Bayer',
    presentacion: '1 Lt',
    nombreComun: 'Clodinafop-propargil + Pinoxaden',
    mecanismoAccion: 'Inhibidores de ACCasa',
    grupoHRAC: 'A',
    familiaQuimica: 'Ariloxifenoxipropionatos + Fenilpirazolinas',
    costoDosisHaUSD: 30.5,
    dosisLtKgHa: 1.2,
    costosHistoricos: [
      { año: 2017, costoARS: 1500, dolar: 16.5, costoUSD: 90.9 },
      { año: 2023, costoARS: 35000, dolar: 350, costoUSD: 100 }
    ]
  },
  {
    marca: 'Roundup Full II',
    categoria: 'HERBICIDAS',
    laboratorio: 'Monsanto/Bayer',
    presentacion: '20 Lt',
    nombreComun: 'Glifosato',
    mecanismoAccion: 'Inhibidores de EPSPS',
    grupoHRAC: 'G',
    familiaQuimica: 'Glicinas',
    costoDosisHaUSD: 12.8,
    dosisLtKgHa: 3.0,
    costosHistoricos: [
      { año: 2017, costoARS: 800, dolar: 16.5, costoUSD: 48.5 },
      { año: 2023, costoARS: 18000, dolar: 350, costoUSD: 51.4 }
    ]
  },
  {
    marca: 'Atrazina 90',
    categoria: 'HERBICIDAS',
    laboratorio: 'Syngenta',
    presentacion: '25 Kg',
    nombreComun: 'Atrazina',
    mecanismoAccion: 'Inhibidores del Fotosistema II',
    grupoHRAC: 'C1',
    familiaQuimica: 'Triazinas',
    costoDosisHaUSD: 18.5,
    dosisLtKgHa: 2.5,
    costosHistoricos: [
      { año: 2017, costoARS: 1200, dolar: 16.5, costoUSD: 72.7 },
      { año: 2023, costoARS: 28000, dolar: 350, costoUSD: 80 }
    ]
  },
  
  // Fertilizantes
  {
    marca: 'Urea 46%',
    categoria: 'FERTILIZANTES',
    laboratorio: 'YPF',
    presentacion: 'Granel',
    nombreComun: 'Urea',
    mecanismoAccion: 'Fuente de Nitrógeno',
    grupoHRAC: 'N/A',
    familiaQuimica: 'Fertilizante Nitrogenado',
    costoDosisHaUSD: 85.0,
    dosisLtKgHa: 200,
    costosHistoricos: [
      { año: 2017, costoARS: 6500, dolar: 16.5, costoUSD: 394 },
      { año: 2023, costoARS: 150000, dolar: 350, costoUSD: 428 }
    ]
  },
  {
    marca: 'Fosfato Diamónico',
    categoria: 'FERTILIZANTES',
    laboratorio: 'Profertil',
    presentacion: 'Granel',
    nombreComun: 'DAP 18-46-0',
    mecanismoAccion: 'Fuente de N y P',
    grupoHRAC: 'N/A',
    familiaQuimica: 'Fertilizante Fosfatado',
    costoDosisHaUSD: 120.0,
    dosisLtKgHa: 150,
    costosHistoricos: [
      { año: 2017, costoARS: 9000, dolar: 16.5, costoUSD: 545 },
      { año: 2023, costoARS: 210000, dolar: 350, costoUSD: 600 }
    ]
  },
  
  // Orgánicos
  {
    marca: 'Compost Premium',
    categoria: 'ORGANICOS',
    laboratorio: 'AgriOrganic',
    presentacion: 'Granel',
    nombreComun: 'Compost orgánico certificado',
    mecanismoAccion: 'Mejoramiento de estructura de suelo',
    grupoHRAC: 'N/A',
    familiaQuimica: 'Materia Orgánica',
    costoDosisHaUSD: 250.0,
    dosisLtKgHa: 5000,
    costosHistoricos: [
      { año: 2023, costoARS: 875000, dolar: 350, costoUSD: 2500 }
    ]
  }
];

// ============ LABORES ============

const laboresData = [
  // Preparación
  {
    categoria: 'PREPARACION',
    labor: 'Rastra con rolo',
    costosHistoricos: [
      { año: 2017, costoHaARS: 650, costoUSD: 39.4 },
      { año: 2023, costoHaARS: 22000, costoUSD: 62.9 }
    ]
  },
  {
    categoria: 'PREPARACION',
    labor: 'Rastra sin rolo',
    costosHistoricos: [
      { año: 2017, costoHaARS: 550, costoUSD: 33.3 },
      { año: 2023, costoHaARS: 19000, costoUSD: 54.3 }
    ]
  },
  {
    categoria: 'PREPARACION',
    labor: 'Subsolador',
    costosHistoricos: [
      { año: 2017, costoHaARS: 800, costoUSD: 48.5 },
      { año: 2023, costoHaARS: 28000, costoUSD: 80.0 }
    ]
  },
  {
    categoria: 'PREPARACION',
    labor: 'Bajar bordo',
    costosHistoricos: [
      { año: 2017, costoHaARS: 450, costoUSD: 27.3 },
      { año: 2023, costoHaARS: 16000, costoUSD: 45.7 }
    ]
  },
  {
    categoria: 'PREPARACION',
    labor: 'Descompactación',
    costosHistoricos: [
      { año: 2017, costoHaARS: 750, costoUSD: 45.5 },
      { año: 2023, costoHaARS: 26000, costoUSD: 74.3 }
    ]
  },
  
  // Plantación
  {
    categoria: 'PLANTACION',
    labor: 'Plantación manual',
    costosHistoricos: [
      { año: 2017, costoHaARS: 4500, costoUSD: 272.7 },
      { año: 2023, costoHaARS: 150000, costoUSD: 428.6 }
    ]
  },
  {
    categoria: 'PLANTACION',
    labor: 'Plantación mecánica',
    costosHistoricos: [
      { año: 2017, costoHaARS: 3200, costoUSD: 194.0 },
      { año: 2023, costoHaARS: 110000, costoUSD: 314.3 }
    ]
  },
  
  // Cultivo
  {
    categoria: 'CULTIVO',
    labor: 'Aplicación de herbicidas',
    costosHistoricos: [
      { año: 2017, costoHaARS: 350, costoUSD: 21.2 },
      { año: 2023, costoHaARS: 12000, costoUSD: 34.3 }
    ]
  },
  {
    categoria: 'CULTIVO',
    labor: 'Fertilización base',
    costosHistoricos: [
      { año: 2017, costoHaARS: 400, costoUSD: 24.2 },
      { año: 2023, costoHaARS: 14000, costoUSD: 40.0 }
    ]
  },
  {
    categoria: 'CULTIVO',
    labor: 'Fertilización foliar',
    costosHistoricos: [
      { año: 2017, costoHaARS: 300, costoUSD: 18.2 },
      { año: 2023, costoHaARS: 10000, costoUSD: 28.6 }
    ]
  },
  
  // Cosecha
  {
    categoria: 'COSECHA',
    labor: 'Cosecha mecanizada',
    costosHistoricos: [
      { año: 2017, costoHaARS: 2800, costoUSD: 169.7 },
      { año: 2023, costoHaARS: 95000, costoUSD: 271.4 }
    ]
  },
  {
    categoria: 'COSECHA',
    labor: 'Descepar',
    costosHistoricos: [
      { año: 2017, costoHaARS: 1200, costoUSD: 72.7 },
      { año: 2023, costoHaARS: 42000, costoUSD: 120.0 }
    ]
  },
  
  // Riego
  {
    categoria: 'RIEGO',
    labor: 'Instalación riego por goteo',
    costosHistoricos: [
      { año: 2023, costoHaARS: 1400000, costoUSD: 4000.0 }
    ]
  },
  {
    categoria: 'RIEGO',
    labor: 'Mantenimiento riego',
    costosHistoricos: [
      { año: 2023, costoHaARS: 35000, costoUSD: 100.0 }
    ]
  }
];

// ============ CAMPAÑAS ============

const campañasData = [
  { nombre: '2023-2024', activa: false },
  { nombre: '2024-2025', activa: false },
  { nombre: '2025-2026', activa: true },
  { nombre: '2026-2027', activa: false }
];

// ============ FUNCIONES DE SEED ============

async function seedInsumos() {
  console.log('📦 Poblando insumos...');
  const batch = db.batch();
  
  for (const insumo of insumosData) {
    const ref = db.collection('insumos').doc();
    batch.set(ref, {
      ...insumo,
      id: ref.id,
      createdAt: Timestamp.now()
    });
  }
  
  await batch.commit();
  console.log(`✓ ${insumosData.length} insumos agregados`);
}

async function seedLabores() {
  console.log('🚜 Poblando labores...');
  const batch = db.batch();
  
  for (const labor of laboresData) {
    const ref = db.collection('labores').doc();
    batch.set(ref, {
      ...labor,
      id: ref.id,
      createdAt: Timestamp.now()
    });
  }
  
  await batch.commit();
  console.log(`✓ ${laboresData.length} labores agregadas`);
}

async function seedCampañas() {
  console.log('📅 Poblando campañas...');
  const batch = db.batch();
  
  for (const campaña of campañasData) {
    const ref = db.collection('campañas').doc();
    batch.set(ref, {
      ...campaña,
      id: ref.id,
      createdAt: Timestamp.now()
    });
  }
  
  await batch.commit();
  console.log(`✓ ${campañasData.length} campañas agregadas`);
}

// ============ EJECUTAR SEED ============

async function runSeed() {
  try {
    console.log('🌾 Iniciando seed de CañaGuard...\n');
    
    await seedInsumos();
    await seedLabores();
    await seedCampañas();
    
    console.log('\n✓ Seed completado exitosamente! 🎉');
    process.exit(0);
  } catch (error) {
    console.error('✗ Error durante seed:', error);
    process.exit(1);
  }
}

// Ejecutar solo si se llama directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  runSeed();
}

export { runSeed, seedInsumos, seedLabores, seedCampañas };

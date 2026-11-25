// Datos de la empresa que aparecen en la interfaz y en la hoja impresa.
// Cambia aquí el nombre, la planta, el código/revisión del formato o el logo (public/logo.svg).

export const COMPANY = {
  name: 'ABTEFLU',
  plant: 'NORTE',
  logo: '/logo.svg',
  /** Texto del pie del formato físico: "FPR- Rev. 0". */
  formCode: 'FPR-',
  formRevision: 'Rev. 0',
  appName: 'Órdenes de Ajuste',
} as const;

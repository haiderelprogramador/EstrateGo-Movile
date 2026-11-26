import { OpcionCasoRequest } from '../../simulacion/models/caso-api.model';
import { FinancieroEntrada } from '../../simulacion/models/financiero.model';

export interface PlantillaCaso {
  id: string;
  nombre: string;
  tipo: string;
  resumen: string;
  mision: string;
  vision: string;
  penalizacionMin: number;
  penalizacionMax: number;
  duracionMin: number;
  financiero: FinancieroEntrada;
  opciones: OpcionCasoRequest[];
}

export const PLANTILLAS_CASOS: readonly PlantillaCaso[] = [
  {
    id: 'cafe-andino',
    nombre: 'Café Andino S.A.S. — Crisis de Capacidad',
    tipo: 'Agroindustria y Exportación',
    resumen: 'Planta al 94%, endeudamiento alto (54,5%) y liquidez ajustada.',
    mision:
      'Tostar y comercializar café de especialidad colombiano con trazabilidad de origen, garantizando pago justo a caficultores y márgenes sostenibles. Situación actual: la planta opera al 94% de capacidad, el endeudamiento es del 54,5% y la prueba ácida está en 0,86x.',
    vision:
      'Consolidarse en 3 años como la tostadora líder del segmento premium andino con presencia en 4 mercados internacionales, manteniendo endeudamiento menor al 45% y margen neto superior al 12%.',
    penalizacionMin: 5,
    penalizacionMax: 10,
    duracionMin: 10,
    financiero: {
      efectivo: 120000000,
      cuentasPorCobrar: 180000000,
      inventarios: 200000000,
      propiedadPlantaEquipo: 550000000,
      activosIntangibles: 50000000,
      cuentasPorPagar: 190000000,
      obligacionesFinancierasCortoPlazo: 160000000,
      obligacionesFinancierasLargoPlazo: 250000000,
      capitalSocial: 350000000,
      utilidadesRetenidas: 80000000,
      ventasNetas: 950000000,
      costoVentas: 570000000,
      gastosAdministracion: 130000000,
      gastosVentas: 110000000,
      gastosFinancieros: 45000000,
      impuestoRenta: 25000000,
      flujoOperativo: 85000000,
      flujoInversion: -40000000,
      flujoFinanciacion: -25000000,
    },
    opciones: [
      {
        opcion:
          'A) Adquirir tostadora industrial con crédito bancario para entrar a 2 cadenas retail nacionales (+25% capacidad, mayor carga financiera).',
        resultado:
          'Las cadenas retail impulsaron las ventas (+22%), pero los descuentos por volumen y el servicio de deuda elevaron los gastos financieros (+35%) y comerciales (+18%).',
        impacto: {
          ventasNetas: { tipo: 'porcentaje', valor: 22 },
          costoVentas: { tipo: 'porcentaje', valor: 16 },
          gastosVentas: { tipo: 'porcentaje', valor: 18 },
          gastosFinancieros: { tipo: 'porcentaje', valor: 35 },
        },
      },
      {
        opcion:
          'B) Rediseñar el portafolio hacia café de origen en suscripción directa y exportación a nichos europeos, sin nueva deuda.',
        resultado:
          'El mix premium elevó el precio promedio (+14% en ventas) y redujo mermas (-6% en costo de ventas), logrando un salto claro en utilidad neta y liquidez.',
        impacto: {
          ventasNetas: { tipo: 'porcentaje', valor: 14 },
          costoVentas: { tipo: 'porcentaje', valor: -6 },
          gastosVentas: { tipo: 'porcentaje', valor: 10 },
          gastosAdministracion: { tipo: 'porcentaje', valor: -4 },
        },
      },
      {
        opcion:
          'C) Congelar expansión, renegociar deuda de corto plazo y recortar gastos operativos para proteger la caja.',
        resultado:
          'La reestructuración redujo gastos administrativos (-14%) y financieros (-22%), pero la falta de inversión comercial hizo caer las ventas (-6%).',
        impacto: {
          ventasNetas: { tipo: 'porcentaje', valor: -6 },
          gastosAdministracion: { tipo: 'porcentaje', valor: -14 },
          gastosVentas: { tipo: 'porcentaje', valor: -10 },
          gastosFinancieros: { tipo: 'porcentaje', valor: -22 },
        },
      },
    ],
  },
  {
    id: 'textilmoda-colombia',
    nombre: 'TextilModa Colombia S.A.S. — Presión de Márgenes',
    tipo: 'Manufactura y Retail',
    resumen: 'Margen neto bajo (4,2%), inventarios altos y alza en telas importadas.',
    mision:
      'Diseñar y confeccionar prendas urbanas en Medellín para tiendas multimarca y comercio electrónico. Situación actual: el costo de telas importadas subió 15%, el inventario creció a $300 millones y el margen neto cayó al 4,2%.',
    vision:
      'Alcanzar un margen neto superior al 9% y reducir la rotación de inventarios mediante producción flexible y canales directos de mayor rentabilidad.',
    penalizacionMin: 5,
    penalizacionMax: 10,
    duracionMin: 10,
    financiero: {
      efectivo: 90000000,
      cuentasPorCobrar: 210000000,
      inventarios: 300000000,
      propiedadPlantaEquipo: 420000000,
      activosIntangibles: 30000000,
      cuentasPorPagar: 220000000,
      obligacionesFinancierasCortoPlazo: 140000000,
      obligacionesFinancierasLargoPlazo: 190000000,
      capitalSocial: 380000000,
      utilidadesRetenidas: 70000000,
      ventasNetas: 1200000000,
      costoVentas: 780000000,
      gastosAdministracion: 150000000,
      gastosVentas: 160000000,
      gastosFinancieros: 35000000,
      impuestoRenta: 25000000,
      flujoOperativo: 65000000,
      flujoInversion: -30000000,
      flujoFinanciacion: -20000000,
    },
    opciones: [
      {
        opcion:
          'A) Sustituir el 40% de insumos importados por proveedores textiles nacionales y lanzar colección cápsula directa por e-commerce.',
        resultado:
          'El abastecimiento local redujo el costo de ventas (-8%) y el canal digital impulsó las ventas (+9%) con un ajuste moderado en pauta (+6%).',
        impacto: {
          ventasNetas: { tipo: 'porcentaje', valor: 9 },
          costoVentas: { tipo: 'porcentaje', valor: -8 },
          gastosVentas: { tipo: 'porcentaje', valor: 6 },
        },
      },
      {
        opcion:
          'B) Liquidar inventario acumulado con descuentos del 25% y abrir 2 puntos físicos nuevos en centros comerciales.',
        resultado:
          'El volumen de ventas creció (+16%), pero los descuentos y arriendos dispararon los gastos de ventas (+24%) y comprimieron la utilidad.',
        impacto: {
          ventasNetas: { tipo: 'porcentaje', valor: 16 },
          costoVentas: { tipo: 'porcentaje', valor: 12 },
          gastosVentas: { tipo: 'porcentaje', valor: 24 },
        },
      },
      {
        opcion:
          'C) Subir precios un 10% en todas las líneas y reducir equipo comercial para contener gastos.',
        resultado:
          'Los gastos comerciales bajaron (-15%), pero el alza de precios sin diferenciación frenó la demanda (-7% en ventas).',
        impacto: {
          ventasNetas: { tipo: 'porcentaje', valor: -7 },
          gastosVentas: { tipo: 'porcentaje', valor: -15 },
          gastosAdministracion: { tipo: 'porcentaje', valor: -6 },
        },
      },
    ],
  },
  {
    id: 'logiexpress-andina',
    nombre: 'LogiExpress Andina S.A.S. — Expansión de Flota',
    tipo: 'Logística y Transporte',
    resumen: 'Buena rentabilidad operativa (8,2%), pero deuda de largo plazo elevada.',
    mision:
      'Operar distribución de última milla y carga refrigerada entre Bogotá, Medellín y Cali. Situación actual: un cliente de alimentos ofrece un contrato anual grande, pero exige ampliar la capacidad de entregas en 30 días.',
    vision:
      'Convertirse en el operador logístico refrigerado más confiable del país, equilibrando crecimiento de flota con disciplina financiera.',
    penalizacionMin: 5,
    penalizacionMax: 10,
    duracionMin: 10,
    financiero: {
      efectivo: 160000000,
      cuentasPorCobrar: 240000000,
      inventarios: 40000000,
      propiedadPlantaEquipo: 760000000,
      activosIntangibles: 50000000,
      cuentasPorPagar: 170000000,
      obligacionesFinancierasCortoPlazo: 130000000,
      obligacionesFinancierasLargoPlazo: 350000000,
      capitalSocial: 420000000,
      utilidadesRetenidas: 90000000,
      ventasNetas: 1100000000,
      costoVentas: 650000000,
      gastosAdministracion: 140000000,
      gastosVentas: 120000000,
      gastosFinancieros: 60000000,
      impuestoRenta: 40000000,
      flujoOperativo: 115000000,
      flujoInversion: -60000000,
      flujoFinanciacion: -35000000,
    },
    opciones: [
      {
        opcion:
          'A) Comprar 6 camiones refrigerados con leasing bancario para atender el 100% del contrato con flota propia.',
        resultado:
          'El contrato disparó los ingresos (+24%), pero el leasing y el mantenimiento elevaron los gastos financieros (+30%) y el costo operativo (+16%).',
        impacto: {
          ventasNetas: { tipo: 'porcentaje', valor: 24 },
          costoVentas: { tipo: 'porcentaje', valor: 16 },
          gastosFinancieros: { tipo: 'porcentaje', valor: 30 },
        },
      },
      {
        opcion:
          'B) Optimizar rutas con software de despacho y subcontratar picos de demanda con transportadores aliados.',
        resultado:
          'La alianza permitió captar el contrato (+15% en ventas) sin nueva deuda, con un leve aumento en administración (+6%) y mejor control de costos (+4%).',
        impacto: {
          ventasNetas: { tipo: 'porcentaje', valor: 15 },
          costoVentas: { tipo: 'porcentaje', valor: 4 },
          gastosAdministracion: { tipo: 'porcentaje', valor: 6 },
        },
      },
      {
        opcion:
          'C) Rechazar el nuevo contrato y concentrarse en clientes actuales renegociando tarifas y reduciendo deuda.',
        resultado:
          'Los gastos financieros bajaron (-18%) y la operación se estabilizó, pero los ingresos crecieron apenas (+3%) frente a competidores que ganaron cuota.',
        impacto: {
          ventasNetas: { tipo: 'porcentaje', valor: 3 },
          costoVentas: { tipo: 'porcentaje', valor: -4 },
          gastosFinancieros: { tipo: 'porcentaje', valor: -18 },
        },
      },
    ],
  },
];

/* Hoja de anatomía muscular: diagrama técnico frontal y posterior con silueta atlética
 * proporcionada y grupos musculares esculpidos. Ilumina énfasis, motor principal y secundarios. */
import { muscleAnatomy, anatomyZones, joinSpanish } from '../services/anatomy.js';
import { esc } from './dom.js';
import { bindSheetDrag } from './sheet-drag.js';

const CLOSE_MS = 280;
const BODY_CX = 96;

let sheet;
let panel;
let titleEl;
let bodyEl;

/* Proyecta un trazado en coordenadas locales (x=0 eje central) al centro cx; flip=-1 espeja. */
function placePath(d, cx, flip = 1) {
  return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) =>
    `${(cx + flip * Number(x)).toFixed(1).replace(/\.0$/, '')},${y}`
  );
}

/* Trazo bilateral simétrico (espejado a izquierda y derecha desde la mitad derecha x >= 0). */
function pair(d, cx) {
  return `<path d="${placePath(d, cx, 1)}"/><path d="${placePath(d, cx, -1)}"/>`;
}

/* Silueta atlética completa (proporción 8 cabezas, y: 24..282). */
const BODY_SILHOUETTE =
  'M0,24 C7.5,24 10.4,29.5 10,38.5 C9.8,43.5 9,47.5 7.2,50.5 C6.2,52 5.4,53 5.5,54 L6.5,59 ' +
  'C13,61.5 22,64.5 29.5,67 C35.5,69.5 38.5,75.5 38.5,83.5 C38.5,89 37,93.5 37.5,98 ' +
  'C39.5,106 41.5,114.5 42.5,122.5 C45.5,132 48,144 49,157.5 ' +
  'C51.5,162 53,167.5 52,174 C51.5,177.5 49,179 47.5,176.5 L45.5,170 L43.5,158.5 ' +
  'C40.5,146 37.5,134 34,123.5 C31.5,113.5 29,103 26.5,93.5 ' +
  'C27.5,103.5 25.5,116 22.5,127.5 C21.5,132.5 22,138 24,144 C26.5,151 27.5,158 28,167 ' +
  'C28.5,182 26.5,198 23.5,213 C22.5,218.5 22,222.5 23,228.5 ' +
  'C24.5,237.5 23.5,248.5 20,258.5 L17,269 L20.5,277.5 C21.5,280.5 19.5,282 16,282 ' +
  'L11.5,281.5 C9.5,281 9,278.5 9.5,274 L10,268.5 C10.5,259 11.5,249.5 12,240 ' +
  'C12.5,232.5 11.5,224.5 10.5,217.5 C9.5,204 8.5,188 6.5,173.5 C5,165 3.5,160 1.5,158.5 ' +
  'L0,158.5 ' +
  'L-1.5,158.5 C-3.5,160 -5,165 -6.5,173.5 C-8.5,188 -9.5,204 -10.5,217.5 ' +
  'C-11.5,224.5 -12.5,232.5 -12,240 C-11.5,249.5 -10.5,259 -10,268.5 L-9.5,274 ' +
  'C-9,278.5 -9.5,281 -11.5,281.5 L-16,282 C-19.5,282 -21.5,280.5 -20.5,277.5 L-17,269 ' +
  'L-20,258.5 C-23.5,248.5 -24.5,237.5 -23,228.5 C-22,222.5 -22.5,218.5 -23.5,213 ' +
  'C-26.5,198 -28.5,182 -28,167 C-27.5,158 -26.5,151 -24,144 C-22,138 -21.5,132.5 -22.5,127.5 ' +
  'C-25.5,116 -27.5,103.5 -26.5,93.5 C-29,103 -31.5,113.5 -34,123.5 ' +
  'C-37.5,134 -40.5,146 -43.5,158.5 L-45.5,170 L-47.5,176.5 C-49,179 -51.5,177.5 -52,174 ' +
  'C-53,167.5 -51.5,162 -49,157.5 C-48,144 -45.5,132 -42.5,122.5 ' +
  'C-41.5,114.5 -39.5,106 -37.5,98 C-37,93.5 -38.5,89 -38.5,83.5 C-38.5,75.5 -35.5,69.5 -29.5,67 ' +
  'C-22,64.5 -13,61.5 -6.5,59 L-5.5,54 C-5.4,53 -6.2,52 -7.2,50.5 C-9,47.5 -9.8,43.5 -10,38.5 C-10.4,29.5 -7.5,24 0,24 Z';

/* Zonas anatómicas frontales (mitad derecha x >= 0, espejadas en ambos lados). */
const FRONT_ZONES = [
  // Pectoral mayor: abanico que converge hacia la cresta del húmero (x≈28, y≈78-83)
  ['pec-clavicular',
    'M3.2,69 C9,68.8 15.5,69.6 21,71.2 L27.8,75.8 L28.1,78.2 C20.5,76.2 11.5,74.2 3.2,72.8 Z'],
  ['pec-esternocostal',
    'M1.6,73 C10.5,74.4 20.5,76.2 28.1,78.2 L28,83.2 C27.2,86 25.2,88.6 22,90.2 C15.8,92.8 8.4,92.4 1.6,90.6 Z'],
  ['pec-abdominal',
    'M1.8,90.6 C8.4,92.4 15.8,92.6 22,90 C25.2,88.4 27.2,85.8 28,83.2 C27.6,88.4 24.4,93.4 18.4,95.8 C12.4,97 6.4,96.2 2.4,94.6 Z'],
  // Pectoral menor (profundo: costillas 3-5 a apófisis coracoides; solo visible si se activa)
  ['pec-menor',
    'M21.5,73.5 L13.5,88.5 L16.2,90 L23.2,76.2 Z M23.2,76.2 L18,91 L20.4,91.8 L24.6,78.5 Z', true],
  // Deltoides (anterior y lateral)
  ['deltoides-anterior',
    'M25,68.5 C29.5,69.5 32.5,73.5 33,80.5 C32.5,85 30.5,88.5 28.5,90.5 C27.5,85 28.5,78 24.5,72.5 Z'],
  ['deltoides-lateral',
    'M29.5,67.5 C35,69.5 38,75 38,83 C38,87.5 36.5,91.5 34.5,93.5 C33.2,89 33.8,82 33.2,76 C32.5,72 31,69.5 29.5,67.5 Z'],
  // Brazos frontales
  ['biceps',
    'M28,93.5 C30.8,94 33.5,95.5 34.5,99 C36,105.5 37.5,113.5 38,120.5 C35.5,121.5 33.5,119.5 32,114.5 C30,107 28,100.5 28,93.5 Z'],
  ['braquial',
    'M35.2,96.5 C37.2,102.5 39.2,111.5 40.5,120.5 L38.5,121 C37.4,113 36,104.5 34.5,98.5 Z'],
  ['braquiorradial',
    'M42.2,123.5 C44.5,130.5 46.5,140 47.6,151 L45.2,151.4 C43.6,141 41.8,131.5 39.2,124 Z'],
  ['flexores-antebrazo',
    'M38.6,124.5 C41.2,131.5 43.2,141 44.6,151.4 L42.5,151.8 C40.6,141.5 38.4,132.5 35.6,125 Z'],
  // Serrato anterior (digitaciones laterales bajo el pectoral)
  ['serrato',
    'M24.5,95.5 L19.5,99.5 L20,103.5 L25.2,100.5 Z M24.8,102 L19.8,105.5 L20.2,109.5 L24.5,107 Z M24,108.5 L19.8,111.5 L20,115 L23.4,113 Z'],
  // Core: recto abdominal en segmentos, oblicuos y transverso profundo
  ['recto-abdominal',
    'M1.4,97.5 L9.2,98.5 C9.8,102.5 9.6,106.5 9,109 L1.4,109 Z ' +
    'M1.4,110.5 L9,110.5 C9.4,114.5 9.2,118.5 8.6,121.5 L1.4,121.5 Z ' +
    'M1.4,123 L8.4,123 C8.6,127.5 8.2,131.5 7.4,135 L1.4,135 Z ' +
    'M1.4,136.5 L7.2,136.5 C6.5,142.5 4.8,147.5 1.4,151 Z'],
  ['oblicuos',
    'M11.2,101.5 C15.8,104 19.5,109.5 21.8,116.5 C21.2,125 20.8,133.5 22.8,143.5 C18.2,147 13,147.5 9.4,143.5 C10.6,133 11.4,118 11.2,101.5 Z'],
  ['transverso',
    'M-18,121.5 C-10,120 10,120 18,121.5 C19.5,128 19.5,134.5 18,140 C10,141.5 -10,141.5 -18,140 C-19.5,134.5 -19.5,128 -18,121.5 Z', true, true],
  // Piernas frontales: recto femoral (central), vasto lateral + medial (cuádriceps) y aductores
  ['cuadriceps',
    // Vasto lateral (curva externa) + vasto medial (lágrima interna sobre la rodilla)
    'M20.5,160.5 C24.8,165 26.8,176.5 26.2,191 C25.4,202 23.2,210 20.5,213.5 C19.5,202 20.2,184 18.8,166.5 Z ' +
    'M12.2,188.5 C14.5,193 15.2,202.5 14.5,212.5 C12.2,213 10.6,210 10.2,204.5 C9.8,197.5 10.6,192 12.2,188.5 Z'],
  ['recto-femoral',
    'M15.8,159.5 C18.5,165 19.5,179.5 19.2,196 C18.8,204.5 17.5,211 16,213.5 C14.5,211 13.4,204 13,195 C12.5,179 13.5,165 15.8,159.5 Z'],
  ['aductores',
    'M4.8,159 C8.5,160.5 11.8,165 12.6,173.5 C12.4,181.5 11.2,189 9.4,194 C7.8,185 6.4,174 4.8,159 Z'],
  ['tibial-anterior',
    'M13,227.5 C15.6,226.2 19,226.8 21.2,229.2 C22.4,236.8 21.4,247 18.8,255.8 C16.8,256.6 14.6,255.6 13.4,251 C12.4,243.2 12.3,234.5 13,227.5 Z'],
];

/* Zonas anatómicas posteriores. */
const BACK_ZONES = [
  // Trapecio (superior, medio e inferior en diamante real)
  ['trapecio-superior',
    'M0,56.5 C3.4,56.8 5,58.5 6.8,60.5 C12.5,62.8 20.5,65.2 26.5,67.5 C21.5,70.2 14.5,71.2 0,70 C-14.5,71.2 -21.5,70.2 -26.5,67.5 C-20.5,65.2 -12.5,62.8 -6.8,60.5 C-5,58.5 -3.4,56.8 0,56.5 Z', false, true],
  ['trapecio-media',
    'M0,71 C11,71.5 19,72.5 22.5,75.5 C21,80.5 18.5,84.5 14,87 C9.5,88 4.5,88 0,88 C-4.5,88 -9.5,88 -14,87 C-18.5,84.5 -21,80.5 -22.5,75.5 C-19,72.5 -11,71.5 0,71 Z', false, true],
  ['trapecio-inferior',
    'M0,89 C6.5,89 11.5,89.2 14.5,88.5 C10.5,98.5 5.5,107 0,113.5 C-5.5,107 -10.5,98.5 -14.5,88.5 C-11.5,89.2 -6.5,89 0,89 Z', false, true],
  // Romboides (profundos entre escápulas; solo visibles si se activan)
  ['romboides',
    'M2.2,74.5 L14,77.5 L13.5,87.5 L2.2,85 Z', true],
  // Deltoides posterior + lateral visible en espalda
  ['deltoides-posterior',
    'M25,68.5 C29.5,69.5 32.8,73.5 33.2,80.5 C32.5,85 30,88.5 27.5,89.5 C26.5,84.5 26.8,77.5 24,72.5 Z'],
  ['deltoides-lateral',
    'M29.5,67.5 C35,69.5 38,75 38,83 C38,87.5 36.5,91.5 34.5,93.5 C33.2,89 33.8,82 33.2,76 C32.5,72 31,69.5 29.5,67.5 Z'],
  // Supraespinoso (profundo en la fosa supraespinosa, bajo el trapecio; solo visible si se activa)
  ['supraespinoso',
    'M14.5,68.8 C18.5,68.2 22.5,69 25.5,70.8 L24.5,73.8 C21,73 17.5,72.8 14.2,72 Z', true],
  // Manguito posterior y redondo mayor
  ['infraespinoso',
    'M16,74.5 C20.5,74.8 24.5,76.5 26,79.8 C25.5,82.8 22.8,85 18.2,85.2 C16.4,82.2 15.8,78.2 16,74.5 Z'],
  ['redondo-menor',
    'M18.4,85.8 C22,85.5 25,84 26.8,84.5 C26.6,86.8 25,88.6 21.8,89 C19.5,89.2 18.2,87.8 18.4,85.8 Z'],
  ['redondo-mayor',
    'M18.5,89.8 C22.5,89.4 25.8,88.4 27.6,89.8 C27,93.6 24.6,96.5 20.5,97 C18.8,94.6 18.2,92.2 18.5,89.8 Z'],
  // Dorsal ancho (alas anatómicas en V convergiendo hacia la fascia lumbar)
  ['dorsal-ancho',
    'M14.5,91.5 C19.5,94.5 24.5,95.5 26.4,94 C26.8,103.5 24.4,114.5 20.4,124.5 C16.2,130.5 10.2,131.5 6.8,125 C8.4,114.5 11.6,102.5 14.5,91.5 Z'],
  // Erector de la columna
  ['erector',
    'M1.6,115 C4.6,116 7,119.5 7.4,125 C7.6,131.5 7.2,137.5 6,142.5 L1.6,142.5 Z'],
  // Tríceps braquial en herradura: cabeza larga (medial) y lateral (externa)
  ['triceps-larga',
    'M28.2,92.5 C30.8,93 32.8,95 33.8,98.5 C35,105 36.2,112.5 36.6,119.5 C34.5,119.5 32.5,115.5 31,109.5 C29.2,102.5 27.8,97 28.2,92.5 Z'],
  ['triceps-lateral',
    'M34.2,94.5 C36.5,96 38.2,100.5 39.6,108.5 C40.5,114 41.2,118.5 40.8,121.5 C38.8,121.2 37.5,117 36.4,110 C35.5,103.5 34.4,98.5 34.2,94.5 Z'],
  ['extensores-antebrazo',
    'M42.2,123.5 C44.6,130.5 46.6,140 47.6,151.2 L42.8,151.8 C40.8,141.5 38.5,132 35.8,124.8 Z'],
  // Glúteo mayor (curvo y encajado dentro del contorno pélvico y pliegue glúteo)
  ['gluteo-mayor',
    'M1.6,144 C9,142.8 17.5,144.2 22.2,148.5 C25.2,154.5 25.4,163.5 22.6,170 C17.5,173.4 11,173.2 7.2,169.5 C5.4,163.5 3.6,158.8 1.6,157.5 Z'],
  // Isquiotibiales (bíceps femoral + semitendinoso)
  ['isquiotibiales',
    'M7.5,174.5 C13,176.5 19.5,175.5 23.8,172.5 C25.2,184 24.2,199 21.8,212.5 C18.5,213 14.5,212.5 11.8,211.5 C10.2,199 8.8,186.5 7.5,174.5 Z'],
  ['gemelos',
    'M13,226.5 C15.4,224.8 19,224.8 21.2,227.2 C22.5,235.2 21.5,245.8 18.6,254.2 C16.5,255 14.6,253.8 13.4,249.5 C12.3,242.2 12.3,233.8 13,226.5 Z'],
];

/* Silueta atlética de perfil (mirando a la derecha +x, perfil clásico griego, y: 24..282). */
const SIDE_SILHOUETTE =
  'M-1.5,23.5 C4.2,23.5 8.4,26.8 9.2,32 L9.4,35.2 L11.6,40.5 C11.8,41.3 10.6,41.9 9.3,41.9 ' +
  'L9.9,43.7 L9.1,44.7 L9.7,45.9 C9.2,46.6 9.1,47.2 9.8,48.4 C10.1,49.8 9.2,51 7.6,51.2 ' +
  'L4.8,51.6 C4.3,52.4 4.2,54 4.2,56 L4.8,61.5 ' +
  'C8.5,64 13.5,66.5 16.5,71.5 C19.5,77 19.8,85.5 17.8,92.5 ' +
  'C16.2,97 14.2,99.5 14.8,106.5 C15.4,114.5 15.2,124.5 14.5,134 C14.2,140.5 15.2,147 15.5,155 ' +
  'C16.5,168.5 16.2,185 13.8,201 C12.5,209.5 11.5,216.5 11.5,221.5 C11.5,225 10.2,229.5 9.5,236.5 ' +
  'C8.5,246.5 7.5,256.5 7.2,265.5 C9.5,269.5 14.5,274 17.5,277.5 C19.2,279.5 18.2,282 14.5,282 ' +
  'L-7.5,282 C-10,282 -10.5,279 -9.5,275 L-7.5,266.5 C-10.5,257.5 -13.8,246.5 -13.5,235 ' +
  'C-13.2,228 -11,222 -10,217 C-12.5,204.5 -15,190 -15.2,174.5 C-18.8,167.5 -19.8,156.5 -17.5,146.5 ' +
  'C-15.5,139.5 -12.2,134.5 -11.5,127.5 C-10.8,119.5 -13.2,110 -15,99.5 C-16.8,89.5 -16.5,78 -13.5,70 ' +
  'C-11,64 -7.5,61 -6.2,55.5 L-6.4,50.5 C-9.8,47.5 -11.8,41.5 -11.4,34.5 C-11,27.2 -7,23.5 -1.5,23.5 Z';

/* Contorno del brazo en vista lateral (superpuesto al torso para mostrar deltoides, bíceps y tríceps). */
const SIDE_ARM_SILHOUETTE =
  'M-1.5,66.5 C5.5,66.5 10.5,71.5 10.2,79.5 C9.8,86 8.2,91 7.2,96.5 C7.5,104 6.2,112.5 4.2,119.5 ' +
  'C6.2,127.5 8.5,138.5 9.2,150.5 C10.8,155.5 11.8,162.5 10.5,169.5 C9.8,173.5 7.5,175 5.8,172.5 ' +
  'L4.2,165 L2.5,152.5 C-0.5,142 -3.2,131.5 -5.2,122.5 C-8.2,114.5 -11,104.5 -11.2,94 ' +
  'C-11.8,86.5 -12.2,78 -10.2,72.5 C-8.5,68 -5.5,66.5 -1.5,66.5 Z';

/* Zonas anatómicas de perfil: torso/pierna (bajo el brazo) y brazo (encima). */
const SIDE_TORSO_ZONES = [
  // Torso en perfil (bajo el brazo)
  ['pec-clavicular',
    'M6.2,69 C10.5,69.5 14.5,71.2 16.8,74.8 L10.2,77.5 C8.8,74.2 7.2,71.5 6.2,69 Z', false, true],
  ['pec-esternocostal',
    'M10.2,77.5 L16.8,74.8 C19.2,79.5 19.2,86 17.4,90.8 C14.5,91.8 11.2,90.5 8.5,87.8 Z', false, true],
  ['pec-abdominal',
    'M8.5,87.8 C11.2,90.5 14.5,91.8 17.4,90.8 C16.6,93.8 14.8,95.8 11.8,95.8 C9.8,94.2 8.8,91.5 8.5,87.8 Z', false, true],
  ['trapecio-superior',
    'M-6.2,57.5 C-8.2,61.8 -11,65.8 -12.6,70.5 L-7.5,70.5 C-5.5,66.5 -4.2,62 -6.2,57.5 Z', false, true],
  ['serrato',
    'M5.4,96.5 L10.2,98 L9.8,102.2 L5.0,100.5 Z M5.0,102.5 L9.9,104.2 L9.5,108.2 L4.6,106.5 Z M4.6,108.5 L9.5,110.2 L9.1,114 L4.2,112.5 Z', false, true],
  ['dorsal-ancho',
    'M-13.8,86.5 C-11,89 -8,91.5 -4.2,93.5 C-3.8,104.5 -4.5,116.5 -7.2,126.5 C-9.8,124.8 -11.4,115.5 -13.2,103.5 C-14.4,96.5 -14.4,91 -13.8,86.5 Z', false, true],
  ['erector',
    'M-11.2,117.5 C-8.8,119 -7.8,124.5 -8.2,131.5 C-8.5,136.5 -9.8,140.5 -12.2,142 C-12.4,136.5 -11.2,126.5 -11.2,117.5 Z', false, true],
  ['recto-abdominal',
    'M9.8,98.5 C12.5,99.5 14.2,104 14.6,110.5 L9.8,110.5 Z ' +
    'M9.8,112.2 L14.8,112.2 C15,117.5 14.8,122 14.4,125.5 L9.8,125.5 Z ' +
    'M9.8,127.2 L14.4,127.2 C14.2,133.5 13.8,139.5 12.8,144.5 L9.5,143.5 Z', false, true],
  ['oblicuos',
    'M-3.2,106.5 C1.5,106 6,108.5 8.8,113.5 C9.2,122.5 9,132.5 8.5,143.5 C3.5,145.5 -2,144.5 -5.8,140.5 C-5.5,129.5 -4.5,117.5 -3.2,106.5 Z', false, true],
  // Pierna y glúteo en perfil
  ['gluteo-mayor',
    'M-15.8,144 C-11.5,142.5 -6.5,145 -3.5,151.5 C-2.2,158.5 -3.2,167.5 -6.8,172.5 C-11.5,173.5 -15.8,171 -17.8,165 C-19.2,158 -18.5,149.5 -15.8,144 Z', false, true],
  ['recto-femoral',
    'M6.2,157.5 C10.5,159.5 14.2,166.5 15.2,178.5 C15.6,191.5 13.8,204.5 11.2,213 C8.8,212.5 7.2,205 6.8,194 C6.2,181 5.8,168 6.2,157.5 Z', false, true],
  ['cuadriceps',
    'M-1.5,161.5 C2.5,160.5 5.8,163.5 6.2,172 C6.6,184.5 7.2,199.5 8.2,212.5 C4.5,213.5 0.5,212 -1.8,208.5 C-2.5,194.5 -2.2,176.5 -1.5,161.5 Z', false, true],
  ['isquiotibiales',
    'M-14.2,173.5 C-10.5,174.5 -5.5,173.5 -2.2,171 C-1.8,184.5 -2.2,199.5 -3.2,212.5 C-6.8,212.5 -9.8,210.5 -11.2,205.5 C-13.2,195 -14.2,184 -14.2,173.5 Z', false, true],
  ['gemelos',
    'M-11,226.5 C-8.2,225 -4.6,226 -2.8,229.8 C-1.8,237.5 -2.8,247.2 -5.8,255 C-8.6,255 -11.2,250.8 -12.2,243.5 C-12.7,236.8 -12.2,230.2 -11,226.5 Z', false, true],
];

const SIDE_ARM_ZONES = [
  // Brazo en perfil (deltoides 3 cabezas + bíceps + braquial + tríceps + antebrazo)
  ['deltoides-anterior',
    'M2.8,68 C6.8,68.8 9.8,73.5 9.6,80.5 C9.2,85.2 7.5,88.8 5.2,90.5 C4.2,85 4.2,76.5 2.8,68 Z', false, true],
  ['deltoides-lateral',
    'M-4.5,67.5 C-1.2,66.8 1.5,67.2 3.2,68.5 C4.6,76.5 4.4,85 2.8,91.5 C0.5,93.2 -2.2,92.8 -4.2,90.5 C-5.2,83.5 -5.2,74.5 -4.5,67.5 Z', false, true],
  ['deltoides-posterior',
    'M-9.8,71.5 C-8.2,68.5 -6.2,67.5 -4.2,67.8 C-4.8,75 -4.8,83 -3.8,89.8 C-6.5,89.2 -9.2,86.5 -10.6,82.5 C-11.2,78.5 -10.8,74.5 -9.8,71.5 Z', false, true],
  ['biceps',
    'M2.2,92.5 C4.8,92.8 6.8,95.5 7,100.5 C7.2,107.5 5.8,114.5 3.6,119.5 C1.5,119 0.4,114.5 0.5,108 C0.6,101.5 1.2,96 2.2,92.5 Z', false, true],
  ['braquial',
    'M-2.2,101.5 C-0.5,101 0.8,103.5 0.8,108.5 C0.8,113.5 0.5,118 0.2,120.5 L-2.4,119.5 C-2.6,113.5 -2.5,107 -2.2,101.5 Z', false, true],
  ['triceps-lateral',
    'M-7.5,91.5 C-4.8,91.5 -2.5,93.8 -1.8,98.5 C-1.2,105.5 -1.6,113.5 -2.8,119.5 C-5.5,119 -7.2,114 -8.2,107 C-8.8,100.5 -8.5,95 -7.5,91.5 Z', false, true],
  ['triceps-larga',
    'M-10.2,90.5 C-9,90.5 -8.1,91.2 -7.4,92.5 C-8.4,98.5 -8.2,106.5 -6.2,114 L-7.2,114.5 C-9.4,107.8 -10.6,99.5 -10.2,90.5 Z', false, true],
  ['braquiorradial',
    'M-0.8,121.5 C1.8,121.5 4.2,125 6.2,132.5 C7.6,138.5 8.4,145 8.2,149.5 L4.2,149 C2.4,141.5 0.6,133 -1.2,124.5 Z', false, true],
  ['extensores-antebrazo',
    'M-4.2,124 C-2.6,131.5 -0.4,141 2.2,150.2 L3.8,149.5 C1.9,141 0.2,132.5 -1.4,124.5 Z', false, true],
];

const SIDE_ZONES = [...SIDE_TORSO_ZONES, ...SIDE_ARM_ZONES];

const FRONT_IDS = new Set(FRONT_ZONES.map((z) => z[0]));
const SIDE_IDS = new Set(SIDE_ZONES.map((z) => z[0]));
const BACK_IDS = new Set(BACK_ZONES.map((z) => z[0]));
const DEEP_ZONES = new Set(
  [...FRONT_ZONES, ...BACK_ZONES].filter((z) => z[2]).map((z) => z[0])
);

const ZONE_LABELS = {
  'pec-clavicular': 'Pectoral mayor · porción clavicular',
  'pec-esternocostal': 'Pectoral mayor · porción esternocostal',
  'pec-abdominal': 'Pectoral mayor · porción abdominal',
  'pec-menor': 'Pectoral menor (profundo)',
  'deltoides-anterior': 'Deltoides · porción anterior',
  'deltoides-lateral': 'Deltoides · porción lateral',
  'deltoides-posterior': 'Deltoides · porción posterior',
  'biceps': 'Bíceps braquial',
  'braquial': 'Braquial',
  'braquiorradial': 'Braquiorradial',
  'flexores-antebrazo': 'Flexores del antebrazo',
  'extensores-antebrazo': 'Extensores del antebrazo',
  'serrato': 'Serrato anterior',
  'recto-abdominal': 'Recto abdominal',
  'oblicuos': 'Oblicuos',
  'transverso': 'Transverso del abdomen (profundo)',
  'cuadriceps': 'Cuádriceps (vastos)',
  'recto-femoral': 'Cuádriceps · recto femoral',
  'aductores': 'Aductores',
  'tibial-anterior': 'Tibial anterior',
  'gemelos': 'Gastrocnemio y sóleo',
  'trapecio-superior': 'Trapecio · porción superior',
  'trapecio-media': 'Trapecio · porción media',
  'trapecio-inferior': 'Trapecio · porción inferior',
  'romboides': 'Romboides (profundo)',
  'supraespinoso': 'Supraespinoso (profundo)',
  'infraespinoso': 'Infraespinoso',
  'redondo-menor': 'Redondo menor',
  'redondo-mayor': 'Redondo mayor',
  'dorsal-ancho': 'Dorsal ancho',
  'erector': 'Erector de la columna',
  'triceps-larga': 'Tríceps braquial · cabeza larga',
  'triceps-lateral': 'Tríceps braquial · cabeza lateral',
  'gluteo-mayor': 'Glúteo mayor',
  'isquiotibiales': 'Isquiotibiales',
};

/* Escultura facial clásica (planos de luz y sombra estilo estatua griega, sin rasgos caricaturescos). */
function classicalHead(cx, view) {
  if (view === 'frontal') {
    return `
      <g class="anat-sculpture" aria-hidden="true">
        <g class="anat-sculpt-shadow">
          ${pair('M1.6,35.6 C3.8,35.2 6.6,35.6 8.2,36.8 C7.4,38.4 4.8,38.8 2,38.2 Z', cx)}
          ${pair('M6.8,41 C8.2,43.5 7.4,47.5 4.8,50.2 C6.2,47.2 6.2,44 5.4,42 Z', cx)}
          <path d="${placePath('M-2.2,42.8 C-1,43.6 1,43.6 2.2,42.8 C1.4,44.1 -1.4,44.1 -2.2,42.8 Z', cx, 1)}"/>
          <path d="${placePath('M-2.8,45.8 C-1.2,45.2 1.2,45.2 2.8,45.8 C1.6,47 -1.6,47 -2.8,45.8 Z', cx, 1)}"/>
          <path d="${placePath('M-5.4,51.4 C-2.4,54 2.4,54 5.4,51.4 C4.8,55.2 2.5,57.2 0,57.4 C-2.5,57.2 -4.8,55.2 -5.4,51.4 Z', cx, 1)}"/>
        </g>
        <g class="anat-sculpt-light">
          <path d="${placePath('M-0.9,35.2 L0.9,35.2 L1.3,42.2 L0,42.8 L-1.3,42.2 Z', cx, 1)}"/>
          ${pair('M3,39.8 C5.2,39.8 7.2,40.8 7.8,42.4 C6.2,42.4 4.2,41.6 3,39.8 Z', cx)}
          <path d="${placePath('M-1.9,49.2 C-0.8,48.8 0.8,48.8 1.9,49.2 C1.5,51.3 0.8,52.2 0,52.2 C-0.8,52.2 -1.5,51.3 -1.9,49.2 Z', cx, 1)}"/>
        </g>
        <g class="anat-sculpt-lines">
          ${pair('M1.4,35.4 C4,34.8 6.8,35.2 8.4,36.4', cx)}
          ${pair('M5.4,54.2 C4.2,58 2.4,61.8 1.2,64.8', cx)}
        </g>
        <path class="anat-sculpt-jaw" d="${placePath('M-7.6,48.5 C-6.2,51 -4,52.6 -2,53.4 C-0.8,53.9 0.8,53.9 2,53.4 C4,52.6 6.2,51 7.6,48.5', cx, 1)}"/>
      </g>`;
  }
  if (view === 'perfil') {
    return `
      <g class="anat-sculpture" aria-hidden="true">
        <g class="anat-sculpt-shadow">
          <path d="${placePath('M5.4,35.8 C7.2,35.6 8.8,36 9.4,37 C8.4,38.4 6.6,38.6 5.2,37.8 Z', cx, 1)}"/>
          <path d="${placePath('M2.2,43.5 C4.2,45.2 4.8,47.8 3.2,49.8 C1.4,49.8 0,48.6 -0.8,47 Z', cx, 1)}"/>
          <path d="${placePath('M-0.8,49.4 C2,50.4 4.8,51.2 6.8,51.3 L4.6,51.8 C4.2,52.6 4.2,54.2 4.2,55.5 C1.8,54.2 0,52 -0.8,49.4 Z', cx, 1)}"/>
        </g>
        <g class="anat-sculpt-light">
          <path d="${placePath('M8.8,35.4 L10.9,40.4 L9.5,40.8 L7.9,36.2 Z', cx, 1)}"/>
          <path d="${placePath('M3.2,39.8 C5.4,39.6 7.4,40.4 8,41.8 C6.2,42.2 4.2,41.6 3.2,39.8 Z', cx, 1)}"/>
          <path d="${placePath('M7.6,47.6 C8.6,47.6 9.4,48.4 9.3,49.6 C8.6,50.4 7.6,50.4 7,49.6 Z', cx, 1)}"/>
        </g>
        <g class="anat-sculpt-lines">
          <path d="${placePath('M5.2,35.3 C7,34.8 8.6,35 9.4,35.6', cx, 1)}"/>
          <path d="${placePath('M-2.2,37.6 C-0.8,36.8 0,38.2 -0.2,40.6 C-0.4,42.2 -1.6,42.6 -2.2,41.6', cx, 1)}"/>
          <path d="${placePath('M-1.8,50.2 C0,54.4 1.8,58.8 3.6,62.5', cx, 1)}"/>
        </g>
        <path class="anat-sculpt-jaw" d="${placePath('M8.6,50.9 C6,51.2 2.4,50.4 -0.6,48.6 C-1.4,47.6 -1.6,45.6 -1.4,43.4', cx, 1)}"/>
      </g>`;
  }
  return `
    <g class="anat-sculpture" aria-hidden="true">
      <g class="anat-sculpt-lines">
        ${pair('M4.5,49.2 C4.2,52.5 3.4,55.5 2.4,58.5', cx)}
      </g>
    </g>`;
}

/* Contornos anatómicos pasivos (clavículas, rótulas, línea de columna). */
function passiveGuides(cx, view) {
  if (view === 'frontal') {
    return `
      <g class="anat-guides" aria-hidden="true">
        ${pair('M2,65 C10,64.2 19,65.2 26.5,67', cx)}
        ${pair('M14,217.5 C16.5,216 19,217.5 18.8,222 C18,225 15,225 13.8,222 Z', cx)}
      </g>`;
  }
  if (view === 'perfil') {
    return `
      <g class="anat-guides" aria-hidden="true">
        <path d="${placePath('M6.5,216 C9.5,216 11,218.5 10.5,222.5 C9.5,225 7,225 6,222 Z', cx, 1)}"/>
      </g>`;
  }
  return `
    <g class="anat-guides" aria-hidden="true">
      <path d="M${cx},66 L${cx},143"/>
    </g>`;
}

function renderZoneGroup([id, d, deep = false, single = false], cx) {
  const cls = deep ? 'anat-zone anat-zone--deep' : 'anat-zone';
  const paths = single ? `<path d="${placePath(d, cx, 1)}"/>` : pair(d, cx);
  return `<g class="${cls}" data-zone="${id}">${paths}</g>`;
}

const ANATOMY_SVG = `
  <svg class="anat-svg" viewBox="24 18 144 270" role="img" aria-label="Mapa anatómico">
    <defs>
      <radialGradient id="anat-body-grad" cx="50%" cy="32%" r="64%" fx="50%" fy="26%">
        <stop offset="0%" stop-color="var(--surface-2)" stop-opacity="0.96"/>
        <stop offset="68%" stop-color="var(--bg)" stop-opacity="1"/>
        <stop offset="100%" stop-color="var(--bg)" stop-opacity="1"/>
      </radialGradient>
      <linearGradient id="anat-passive-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--surface-elevated)" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="var(--surface-2)" stop-opacity="0.62"/>
      </linearGradient>
      <radialGradient id="anat-grad-hi" cx="46%" cy="28%" r="74%">
        <stop offset="0%" stop-color="var(--primary)" stop-opacity="1"/>
        <stop offset="65%" stop-color="var(--primary-hover)" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="var(--primary-active)" stop-opacity="0.86"/>
      </radialGradient>
      <radialGradient id="anat-grad-mid" cx="48%" cy="30%" r="75%">
        <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.50"/>
        <stop offset="100%" stop-color="var(--primary-active)" stop-opacity="0.28"/>
      </radialGradient>
    </defs>
    <g class="anat-view" data-view="frontal">
      <path class="anat-silhouette" d="${placePath(BODY_SILHOUETTE, BODY_CX, 1)}" aria-hidden="true"/>
      ${classicalHead(BODY_CX, 'frontal')}
      ${passiveGuides(BODY_CX, 'frontal')}
      ${FRONT_ZONES.map((z) => renderZoneGroup(z, BODY_CX)).join('')}
      <g class="anat-fibers" aria-hidden="true">
        ${pair('M2,70.5 C10,70.4 19,72 27.4,76 M2,80 C11,80.4 20,80.8 27.9,81 M2,86 C10,87.4 19,86.6 27.7,83.4', BODY_CX)}
      </g>
    </g>
    <g class="anat-view" data-view="perfil" hidden>
      <path class="anat-silhouette" d="${placePath(SIDE_SILHOUETTE, BODY_CX, 1)}" aria-hidden="true"/>
      ${classicalHead(BODY_CX, 'perfil')}
      ${passiveGuides(BODY_CX, 'perfil')}
      ${SIDE_TORSO_ZONES.map((z) => renderZoneGroup(z, BODY_CX)).join('')}
      <path class="anat-silhouette anat-arm-overlay" d="${placePath(SIDE_ARM_SILHOUETTE, BODY_CX, 1)}" aria-hidden="true"/>
      ${SIDE_ARM_ZONES.map((z) => renderZoneGroup(z, BODY_CX)).join('')}
    </g>
    <g class="anat-view" data-view="posterior" hidden>
      <path class="anat-silhouette" d="${placePath(BODY_SILHOUETTE, BODY_CX, 1)}" aria-hidden="true"/>
      ${classicalHead(BODY_CX, 'posterior')}
      ${passiveGuides(BODY_CX, 'posterior')}
      ${BACK_ZONES.map((z) => renderZoneGroup(z, BODY_CX)).join('')}
    </g>
  </svg>`;

function ensureSheet() {
  if (sheet) return;
  sheet = document.createElement('div');
  sheet.className = 'picker-sheet anatomy-sheet';
  sheet.hidden = true;
  sheet.innerHTML = `
    <button type="button" class="picker-backdrop" aria-label="Cerrar"></button>
    <div class="picker-panel" role="dialog" aria-modal="true" aria-labelledby="anat-sheet-title" tabindex="-1">
      <div class="rest-sheet-grabber" aria-hidden="true"><span></span></div>
      <div class="picker-head">
        <p class="picker-title" id="anat-sheet-title"></p>
      </div>
      <div class="anat-sheet-body"></div>
    </div>`;
  document.body.append(sheet);
  panel = sheet.querySelector('.picker-panel');
  titleEl = sheet.querySelector('#anat-sheet-title');
  bodyEl = sheet.querySelector('.anat-sheet-body');

  sheet.querySelector('.picker-backdrop').addEventListener('click', () => closeAnatomySheet());
  sheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeAnatomySheet(); }
  });
  window.addEventListener('hashchange', () => closeAnatomySheet({ immediate: true }));
  bindSheetDrag({
    sheet,
    panel,
    backdrop: sheet.querySelector('.picker-backdrop'),
    zones: [sheet.querySelector('.rest-sheet-grabber'), sheet.querySelector('.picker-head')],
    onClose: () => closeAnatomySheet({ immediate: true }),
  });
}

function cap(str) {
  return str ? str[0].toUpperCase() + str.slice(1) : '';
}

const BASE_VB = { x: 24, y: 18, w: 144, h: 270, cx: 96, cy: 153 };
const SWIPE_EDGE_GUARD = 24;

function bindNaturalZoom(frame, svg, { onSwipe, onZoomChange } = {}) {
  const MIN = 1;
  const MAX = 3.0;
  const ptrs = new Map();
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let animRaf = 0;
  let renderRaf = 0;
  let lastDist = 0;
  let lastMid = null;
  let dragStart = null;
  let didDrag = false;
  let lastTapAt = 0;
  let lastTapPt = null;

  const pxPerUnit = (s = scale) => {
    const rect = frame.getBoundingClientRect();
    const vw = BASE_VB.w / s;
    const vh = BASE_VB.h / s;
    return {
      rect,
      ppu: Math.min(rect.width / vw, rect.height / vh) || 1,
      vw,
      vh,
    };
  };

  const clampVals = (s, x, y) => {
    const cs = Math.max(MIN, Math.min(MAX, s));
    if (cs <= 1.02) return { s: 1, x: 0, y: 0 };
    const maxX = BASE_VB.w * 0.45 * (1 - 1 / cs);
    const maxY = BASE_VB.h * 0.48 * (1 - 1 / cs);
    return {
      s: cs,
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const flushVb = () => {
    renderRaf = 0;
    const vw = BASE_VB.w / scale;
    const vh = BASE_VB.h / scale;
    const vx = BASE_VB.cx - vw / 2 - tx;
    const vy = BASE_VB.cy - vh / 2 - ty;
    svg.setAttribute('viewBox', `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`);
    frame.classList.toggle('is-zoomed', scale > 1.02);
    if (onZoomChange) onZoomChange(scale);
  };

  const scheduleVb = (immediate = false) => {
    if (immediate) {
      if (renderRaf) { cancelAnimationFrame(renderRaf); renderRaf = 0; }
      flushVb();
      return;
    }
    if (!renderRaf) renderRaf = requestAnimationFrame(flushVb);
  };

  const apply = (nextS, nextX, nextY, animate = false, immediate = false) => {
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0; }
    const target = clampVals(nextS, nextX, nextY);
    if (!animate) {
      scale = target.s; tx = target.x; ty = target.y;
      scheduleVb(immediate);
      return;
    }
    const startS = scale;
    const startX = tx;
    const startY = ty;
    const t0 = performance.now();
    const dur = 190;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - (1 - p) ** 3;
      scale = startS + (target.s - startS) * e;
      tx = startX + (target.x - startX) * e;
      ty = startY + (target.y - startY) * e;
      flushVb();
      if (p < 1) animRaf = requestAnimationFrame(step);
      else animRaf = 0;
    };
    animRaf = requestAnimationFrame(step);
  };

  const zoomAt = (nextScale, clientX, clientY, animate = false) => {
    const clampedS = Math.max(MIN, Math.min(MAX, nextScale));
    if (clampedS <= 1.02) { apply(1, 0, 0, animate); return; }
    const cur = pxPerUnit(scale);
    const nxt = pxPerUnit(clampedS);
    const curCx = BASE_VB.cx - tx;
    const curCy = BASE_VB.cy - ty;
    const dx = clientX - (cur.rect.left + cur.rect.width / 2);
    const dy = clientY - (cur.rect.top + cur.rect.height / 2);
    const svgX = curCx + dx / cur.ppu;
    const svgY = curCy + dy / cur.ppu;
    const nextCx = svgX - dx / nxt.ppu;
    const nextCy = svgY - dy / nxt.ppu;
    apply(clampedS, BASE_VB.cx - nextCx, BASE_VB.cy - nextCy, animate);
  };

  frame.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.anat-zoom-controls')) return;
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0; }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    didDrag = false;
    if (ptrs.size === 1) {
      const fromEdge = e.clientX < SWIPE_EDGE_GUARD || e.clientX > window.innerWidth - SWIPE_EDGE_GUARD;
      dragStart = { x: e.clientX, y: e.clientY, tx, ty, fromEdge };
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      lastDist = Math.hypot(b.x - a.x, b.y - a.y);
      lastMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      didDrag = true;
    }
  });

  frame.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (lastDist > 0 && lastMid) {
        const { ppu } = pxPerUnit(scale);
        tx += (mid.x - lastMid.x) / ppu;
        ty += (mid.y - lastMid.y) / ppu;
        zoomAt(scale * (dist / lastDist), mid.x, mid.y, false);
      }
      lastDist = dist;
      lastMid = mid;
      didDrag = true;
    } else if (ptrs.size === 1 && dragStart && scale > 1.02) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 5) {
        didDrag = true;
        const { ppu } = pxPerUnit(scale);
        apply(scale, dragStart.tx + dx / ppu, dragStart.ty + dy / ppu, false);
      }
    }
  });

  const endPtr = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const wasSingle = ptrs.size === 1;
    const startSnap = dragStart;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) { lastDist = 0; lastMid = null; }
    if (ptrs.size === 1) {
      const [rem] = [...ptrs.values()];
      dragStart = { x: rem.x, y: rem.y, tx, ty, fromEdge: false };
    } else {
      dragStart = null;
    }
    if (wasSingle && scale <= 1.02 && startSnap && !startSnap.fromEdge && e.type === 'pointerup' && onSwipe) {
      const dx = e.clientX - startSnap.x;
      const dy = e.clientY - startSnap.y;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        didDrag = true;
        onSwipe(dx < 0 ? 1 : -1);
        return;
      }
    }
    if (wasSingle && !didDrag && e.type === 'pointerup') {
      const now = Date.now();
      if (lastTapPt && now - lastTapAt < 300 && Math.hypot(e.clientX - lastTapPt.x, e.clientY - lastTapPt.y) < 28) {
        zoomAt(scale > 1.15 ? 1 : 2.1, e.clientX, e.clientY, true);
        lastTapAt = 0;
        lastTapPt = null;
        didDrag = true;
      } else {
        lastTapAt = now;
        lastTapPt = { x: e.clientX, y: e.clientY };
      }
    }
  };
  frame.addEventListener('pointerup', endPtr);
  frame.addEventListener('pointercancel', endPtr);

  frame.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    zoomAt(scale * factor, e.clientX, e.clientY, false);
  }, { passive: false });

  return {
    reset: (animate = true) => apply(1, 0, 0, animate, !animate),
    focusBox: (box, animate = false) => {
      if (!box) { apply(1, 0, 0, animate, !animate); return; }
      const padX = 24;
      const padY = 26;
      const bw = Math.max(40, box.width + padX * 2);
      const bh = Math.max(60, box.height + padY * 2);
      const s = Math.max(1.18, Math.min(2.05, Math.min(BASE_VB.w / bw, BASE_VB.h / bh)));
      const bx = box.x + box.width / 2;
      const by = box.y + box.height / 2;
      apply(s, BASE_VB.cx - bx, BASE_VB.cy - by, animate, !animate);
    },
    stepZoom: (delta) => {
      const next = delta > 0 ? scale * 1.38 : scale / 1.38;
      apply(next <= 1.08 ? 1 : next, tx, ty, true);
    },
    wasDragged: () => didDrag,
  };
}

function initialView(zones) {
  const primaries = zones.enfasis.length ? zones.enfasis : zones.principal;
  const frontHits = primaries.filter((z) => FRONT_IDS.has(z)).length;
  const backHits = primaries.filter((z) => BACK_IDS.has(z)).length;
  return backHits > frontHits ? 'posterior' : 'frontal';
}

function zoneRole(id, zones) {
  if (zones.enfasis.includes(id)) return 'Énfasis';
  if (zones.principal.includes(id)) return 'Principal';
  if (zones.secundarios.includes(id)) return 'También trabaja';
  return 'En reposo';
}

export function openAnatomySheet(exerciseName, grupo = '') {
  const info = muscleAnatomy(exerciseName);
  const zones = anatomyZones(exerciseName);
  if (!info || !zones) return false;

  ensureSheet();
  titleEl.textContent = exerciseName;

  const hasEnfasis = zones.enfasis.length > 0;
  const hasSec = info.secundarios.length > 0;
  const allActive = [...zones.enfasis, ...zones.principal, ...zones.secundarios];
  const hasDeep = allActive.some((z) => DEEP_ZONES.has(z));
  const hasFrontActive = allActive.some((z) => FRONT_IDS.has(z));
  const hasSideActive = allActive.some((z) => SIDE_IDS.has(z));
  const hasBackActive = allActive.some((z) => BACK_IDS.has(z));
  const startView = initialView(zones);
  const multiPrimary = info.principales.length > 1;
  const principalLine = info.enfasis
    ? `${cap(info.principal)} — énfasis en ${info.enfasis}`
    : cap(joinSpanish(info.principales));
  const svgSummary = hasSec
    ? `Mapa anatómico de ${exerciseName}: principal ${principalLine}; también trabajan ${joinSpanish(info.secundarios)}.`
    : `Mapa anatómico de ${exerciseName}: principal ${principalLine}.`;

  bodyEl.innerHTML = `
    <div class="anat-diagram-card">
      <div class="anat-view-switch" role="tablist" aria-label="Vista anatómica">
        <button type="button" class="anat-view-btn" role="tab" data-switch-view="frontal" aria-selected="${startView === 'frontal'}">
          <span>Frontal</span>
          ${hasFrontActive ? '<i class="anat-view-dot" aria-hidden="true"></i>' : ''}
        </button>
        <button type="button" class="anat-view-btn" role="tab" data-switch-view="perfil" aria-selected="false">
          <span>Perfil</span>
          ${hasSideActive ? '<i class="anat-view-dot" aria-hidden="true"></i>' : ''}
        </button>
        <button type="button" class="anat-view-btn" role="tab" data-switch-view="posterior" aria-selected="${startView === 'posterior'}">
          <span>Posterior</span>
          ${hasBackActive ? '<i class="anat-view-dot" aria-hidden="true"></i>' : ''}
        </button>
      </div>
      <div class="anat-svg-frame">
        ${ANATOMY_SVG}
        <div class="anat-zoom-controls" aria-label="Zoom del mapa">
          <button type="button" class="anat-zoom-btn" data-zoom="in" aria-label="Acercar mapa">+</button>
          <button type="button" class="anat-zoom-btn" data-zoom="out" aria-label="Alejar mapa">−</button>
        </div>
      </div>
      <div class="anat-inspect" aria-live="polite">
        <span class="anat-inspect-hint">Toca un músculo · doble toque para vista completa</span>
      </div>
      <div class="anat-legend" aria-hidden="true"></div>
    </div>
    <dl class="anat-details">
      <div class="anat-row">
        <dt>${multiPrimary ? 'Músculos principales' : 'Músculo principal'}</dt>
        <dd>${esc(principalLine)}${grupo ? ` <span class="anat-group-tag">${esc(grupo)}</span>` : ''}</dd>
      </div>
      ${hasSec ? `
        <div class="anat-row">
          <dt>También trabajan</dt>
          <dd>${esc(info.secundarios.map(cap).join(', '))}</dd>
        </div>` : ''}
      ${info.nota ? `<p class="anat-note">${esc(info.nota)}</p>` : ''}
    </dl>`;

  const VIEW_ORDER = ['frontal', 'perfil', 'posterior'];
  let curView = startView;
  const frame = bodyEl.querySelector('.anat-svg-frame');
  const svg = bodyEl.querySelector('.anat-svg');
  const inspectEl = bodyEl.querySelector('.anat-inspect');
  const legendEl = bodyEl.querySelector('.anat-legend');
  const zoomOutBtn = bodyEl.querySelector('[data-zoom="out"]');
  const zoomInBtn = bodyEl.querySelector('[data-zoom="in"]');
  svg.setAttribute('aria-label', svgSummary);
  let zoom;
  const mark = (ids, cls) => {
    for (const id of ids) {
      svg.querySelectorAll(`[data-zone="${id}"]`).forEach((node) => node.classList.add(cls));
    }
  };
  mark(zones.secundarios, 'is-secundario');
  mark(zones.principal, hasEnfasis ? 'is-principal' : 'is-principal-solo');
  mark(zones.enfasis, 'is-enfasis');

  const clearInspect = () => {
    svg.querySelectorAll('.is-inspected').forEach((n) => n.classList.remove('is-inspected'));
    inspectEl.innerHTML = '<span class="anat-inspect-hint">Toca un músculo · doble toque para vista completa</span>';
  };

  const updateLegend = (viewG) => {
    const vEnf = !!viewG.querySelector('.is-enfasis');
    const vPri = !!viewG.querySelector('.is-principal, .is-principal-solo');
    const vSec = !!viewG.querySelector('.is-secundario');
    const vDeep = !!viewG.querySelector('.anat-zone--deep.is-enfasis, .anat-zone--deep.is-principal, .anat-zone--deep.is-principal-solo, .anat-zone--deep.is-secundario');
    const items = [];
    if (vEnf) items.push('<span class="anat-legend-item"><i class="anat-swatch anat-swatch--enfasis"></i>Énfasis</span>');
    if (vPri) items.push(`<span class="anat-legend-item"><i class="anat-swatch ${hasEnfasis ? 'anat-swatch--principal' : 'anat-swatch--enfasis'}"></i>Principal</span>`);
    if (vSec) items.push('<span class="anat-legend-item"><i class="anat-swatch anat-swatch--sec"></i>También trabajan</span>');
    if (vDeep) items.push('<span class="anat-legend-item"><i class="anat-swatch anat-swatch--deep"></i>Profundo</span>');
    legendEl.innerHTML = items.length
      ? items.join('')
      : '<span class="anat-legend-item">Sin músculos activos en esta vista</span>';
  };

  const activeBoxFor = (viewG) => {
    const active = viewG.querySelectorAll('.is-enfasis, .is-principal, .is-principal-solo, .is-secundario');
    if (!active.length) return null;
    let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
    for (const el of active) {
      try {
        const b = el.getBBox();
        if (!b || (!b.width && !b.height)) continue;
        if (b.x < minX) minX = b.x;
        if (b.y < minY) minY = b.y;
        if (b.x + b.width > maxX) maxX = b.x + b.width;
        if (b.y + b.height > maxY) maxY = b.y + b.height;
      } catch {}
    }
    if (!Number.isFinite(minX)) return null;
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  };

  const setView = (view, animate = false) => {
    curView = view;
    let activeG = null;
    svg.querySelectorAll('.anat-view').forEach((g) => {
      const match = g.dataset.view === view;
      g.toggleAttribute('hidden', !match);
      if (match) activeG = g;
    });
    bodyEl.querySelectorAll('.anat-view-btn').forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.switchView === view));
    });
    if (activeG) updateLegend(activeG);
    if (zoom) {
      const box = activeG ? activeBoxFor(activeG) : null;
      zoom.focusBox(box, animate);
    }
    clearInspect();
  };
  zoom = bindNaturalZoom(frame, svg, {
    onSwipe: (dir) => {
      const next = (VIEW_ORDER.indexOf(curView) + dir + VIEW_ORDER.length) % VIEW_ORDER.length;
      setView(VIEW_ORDER[next], true);
    },
    onZoomChange: (s) => {
      if (zoomOutBtn) zoomOutBtn.disabled = s <= 1.02;
      if (zoomInBtn) zoomInBtn.disabled = s >= 2.95;
    },
  });

  bodyEl.querySelector('.anat-zoom-controls').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-zoom]');
    if (!btn) return;
    e.stopPropagation();
    zoom.stepZoom(btn.dataset.zoom === 'in' ? 1 : -1);
  });

  bodyEl.querySelector('.anat-view-switch').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-switch-view]');
    if (btn) setView(btn.dataset.switchView, true);
  });

  svg.addEventListener('click', (e) => {
    if (zoom.wasDragged()) return;
    const zone = e.target.closest('.anat-zone');
    if (!zone) { clearInspect(); return; }
    const id = zone.dataset.zone;
    const label = ZONE_LABELS[id] || id;
    const role = zoneRole(id, zones);
    svg.querySelectorAll('.is-inspected').forEach((n) => n.classList.remove('is-inspected'));
    svg.querySelectorAll(`[data-zone="${id}"]`).forEach((n) => n.classList.add('is-inspected'));
    inspectEl.innerHTML = `<span class="anat-inspect-name">${esc(label)}</span><span class="anat-inspect-role">${esc(role)}</span>`;
  });

  sheet.hidden = false;
  document.body.classList.add('picker-open');
  setView(startView, false);
  requestAnimationFrame(() => sheet.classList.add('open'));
  panel.focus({ preventScroll: true });
  return true;
}

export function closeAnatomySheet({ immediate = false } = {}) {
  if (!sheet || sheet.hidden) return;
  sheet.classList.remove('open');
  const hide = () => {
    if (sheet.classList.contains('open')) return;
    sheet.hidden = true;
    if (!document.querySelector('.picker-sheet.open')) document.body.classList.remove('picker-open');
  };
  if (immediate || matchMedia('(prefers-reduced-motion: reduce)').matches) hide();
  else setTimeout(hide, CLOSE_MS);
}

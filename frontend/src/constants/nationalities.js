export const OTHER_NATIONALITY = 'Otro';

export const POPULAR_NATIONALITIES = [
  'Argentina',
  'Uruguay',
  'Brasil',
  'Chile',
  'Paraguay',
  'Bolivia',
  'Perú',
  'Colombia',
  'Ecuador',
  'Venezuela',
  'México',
  'Estados Unidos',
  'Canadá',
  'España',
  'Italia',
  'Francia',
  'Alemania',
  'Reino Unido',
  'Portugal',
  'Suiza',
  'Países Bajos',
  'Bélgica',
  'Irlanda',
  'Suecia',
  'Japón',
  'Corea del Sur',
  'China',
  'Australia',
  'Israel',
  'Sudáfrica',
];

export function normalizeSearchText(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

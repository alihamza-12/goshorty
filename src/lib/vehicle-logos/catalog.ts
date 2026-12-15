import brands from './brands.json';

// Exact manufacturer matches only: never infer a brand from a model or substring.
export function makeKey(value: string): string {
  const key = value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const aliases: Record<string,string> = {
    VW: 'VOLKSWAGEN', MERCEDES: 'MERCEDESBENZ', MERCEDESBENZCARS: 'MERCEDESBENZ',
    LANDROVER: 'LANDROVER', ROLLSROYCE: 'ROLLSROYCE', CITROËN: 'CITROEN',
  };
  return aliases[key] || key;
}
const paths = new Map(Object.entries(brands).map(([name, file]) => [makeKey(name), `/manufacturer-logos/${file}`]));
export function localLogo(make: string): string | null { return paths.get(makeKey(make)) || null; }

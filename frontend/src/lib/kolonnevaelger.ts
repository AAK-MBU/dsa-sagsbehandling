/**
 * The column chooser's list of shown columns (R19). A tab's choice is a list
 * of column keys, and the list's order is the order the grid shows them in.
 * `alle` is every column key in the order the page defines them; it decides
 * where a column goes when it is shown again.
 */

/** A list in the page's own order — what every list was before R19. */
export function ordnet(valgte: string[], alle: string[]): string[] {
  const vist = new Set(valgte);
  return alle.filter((key) => vist.has(key));
}

/**
 * Show or hide one column. A column shown again goes in front of the first
 * shown column that the page defines after it, so a list nobody has
 * reordered stays in the page's order; otherwise it goes last.
 */
export function skiftkolonne(valgte: string[], key: string, alle: string[]): string[] {
  if (valgte.includes(key)) return valgte.filter((k) => k !== key);

  const plads = alle.indexOf(key);
  const foran = valgte.findIndex((k) => alle.indexOf(k) > plads);
  if (plads === -1 || foran === -1) return [...valgte, key];
  return [...valgte.slice(0, foran), key, ...valgte.slice(foran)];
}

/**
 * Move one column a step left (-1) or right (1). A fixed column (Navn, which
 * stays in view when the grid scrolls sideways) neither moves nor lets
 * another column past it. A step off either end changes nothing.
 */
export function flytkolonne(valgte: string[], key: string, retning: -1 | 1, faste: string[] = []): string[] {
  const fra = valgte.indexOf(key);
  const til = fra + retning;
  if (fra === -1 || til < 0 || til >= valgte.length) return valgte;
  if (faste.includes(key) || faste.includes(valgte[til])) return valgte;

  const ny = [...valgte];
  [ny[fra], ny[til]] = [ny[til], ny[fra]];
  return ny;
}

/** Whether flytkolonne would move the column, for enabling its arrow. */
export function kanflytte(valgte: string[], key: string, retning: -1 | 1, faste: string[] = []): boolean {
  return flytkolonne(valgte, key, retning, faste) !== valgte;
}

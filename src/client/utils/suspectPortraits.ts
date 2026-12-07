import portrait1 from '../assets/portrait-1.jpg';
import portrait2 from '../assets/portrait-2.jpg';
import portrait3 from '../assets/portrait-3.jpg';

const PORTRAIT_BY_INDEX: readonly string[] = [portrait1, portrait2, portrait3];

/**
 * Returns the local bundled noir Polaroid portrait for a suspect by canonical
 * display index (0 = Dr. Arthur Miller, 1 = Sarah Vance, 2 = James Mercer).
 * Indexed neutrally so zero internal suspect IDs appear in client code.
 */
export const getSuspectPortraitByIndex = (index: number): string =>
  PORTRAIT_BY_INDEX[index] ?? portrait1;

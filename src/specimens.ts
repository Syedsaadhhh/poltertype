export type SpecimenId = 'crossed-labels' | 'twin-ids';

export type SpecimenRecord = Readonly<{
  id: SpecimenId;
  accession: '01' | '02';
  title: string;
  fixtureId: string;
  heading: string;
  instruction: string;
}>;

/** Presentation registry only. Core state/validation remains specimen-specific. */
export const SPECIMENS: readonly SpecimenRecord[] = Object.freeze([
  Object.freeze({
    id: 'crossed-labels',
    accession: '01',
    title: 'Crossed Labels',
    fixtureId: 'crossed-labels-v1',
    heading: 'Community signup',
    instruction: 'Both labels look ordinary. Try clicking Email address before you reveal the wiring.',
  }),
  Object.freeze({
    id: 'twin-ids',
    accession: '02',
    title: 'Twin IDs',
    fixtureId: 'twin-ids-v1',
    heading: 'Address details',
    instruction: 'Two fields share an ID. The labels lead to the first matching field.',
  }),
]);

export function specimen(id: SpecimenId): SpecimenRecord {
  const found = SPECIMENS.find((entry) => entry.id === id);
  if (!found) throw new Error(`Unknown specimen ${id}`);
  return found;
}

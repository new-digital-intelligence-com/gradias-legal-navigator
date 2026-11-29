import type {Instrument, Requirement} from './content';
import type {WorkbookTable} from './xlsx-export';

export const MATRIX_COUNTRIES = ['Germany', 'UK', 'US'] as const;
export type MatrixCountry = typeof MATRIX_COUNTRIES[number];
export type MatrixFilters = {
  countries: MatrixCountry[];
  documentIds: string[] | null;
  category: string;
  type: 'All types' | 'Law & regulatory rules' | 'Guidance';
  view: 'overview' | 'instruments';
};

// One reviewed matrix entry per Bundesland. Extra NRW and cross-state guidance
// have separate IDs and are deliberately outside this preset.
export const GERMAN_STATE_GUIDANCE_IDS = [
  'G-BW', 'G-BY', 'G-BE', 'G-BB', 'G-HB', 'G-HH', 'G-HE', 'G-MV',
  'G-NI', 'G-NW', 'G-RP', 'G-SL', 'G-SN', 'G-ST', 'G-SH', 'G-TH',
];

export function defaultMatrixFilters(): MatrixFilters {
  return {countries: [...MATRIX_COUNTRIES], documentIds: null, category: 'All topics', type: 'All types', view: 'overview'};
}

export function germanStateGuidanceFilters(): MatrixFilters {
  return {countries: ['Germany'], documentIds: [...GERMAN_STATE_GUIDANCE_IDS], category: 'All topics', type: 'Guidance', view: 'instruments'};
}

export function matrixInstruments(instruments: Instrument[], filters: MatrixFilters): Instrument[] {
  return instruments.filter(instrument =>
    filters.countries.some(country => instrument.country.startsWith(country)) &&
    (filters.type === 'All types' || (instrument.type.startsWith('Recommendation') === (filters.type === 'Guidance'))) &&
    (filters.documentIds === null || filters.documentIds.includes(instrument.id))
  );
}

export function matrixRequirements(requirements: Requirement[], category: string, query: string): Requirement[] {
  const search = query.trim().toLowerCase();
  return requirements.filter(requirement =>
    (category === 'All topics' || requirement.category === category) &&
    `${requirement.id} ${requirement.title} ${requirement.category}`.toLowerCase().includes(search)
  );
}

// null means all documents; [] means none. Bulk actions affect only the IDs
// displayed in the picker, preserving choices outside its current search.
export function updateDocumentSelection(current: string[] | null, allIds: string[], shownIds: string[], include: boolean): string[] {
  const selected = new Set(current ?? allIds);
  for (const id of shownIds) {
    if (include) selected.add(id);
    else selected.delete(id);
  }
  return allIds.filter(id => selected.has(id));
}

export function matrixWorkbook(requirements: Requirement[], instruments: Instrument[], reviewDate: string, scope: string): WorkbookTable {
  return {
    title: `Gradias requirements — ${scope}`,
    columns: ['Requirement ID', 'Requirement', 'Topic', ...instruments.map(i => `${i.id} | ${i.country} | ${i.title}`)],
    rows: requirements.map(r => [r.id, r.title, r.category, ...instruments.map(i => r.cells.find(c => c.instrumentId === i.id)?.value || '')]),
    note: `Research snapshot: ${reviewDate}. Yes means stated in the source; it does not establish applicability or compliance. No is not permission. Current country, document, topic, instrument-type and requirement-search filters apply.`,
    sources: instruments,
  };
}

export function evidenceInstruments(instruments: Instrument[], requirement: Requirement, selection: {country: string; instrumentId?: string; instrumentIds?: string[]}): Instrument[] {
  return instruments.filter(instrument =>
    (selection.instrumentIds === undefined || selection.instrumentIds.includes(instrument.id)) &&
    (selection.instrumentId ? instrument.id === selection.instrumentId :
      (selection.country === 'All' || instrument.country.startsWith(selection.country)) &&
      requirement.cells.some(cell => cell.instrumentId === instrument.id && cell.value === 'Yes'))
  );
}

import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const content = JSON.parse(fs.readFileSync(new URL('../data/content.json', import.meta.url), 'utf8'));
const source = fs.readFileSync(new URL('../lib/matrix-filters.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
const compiledModule = {exports: {}};
new Function('module', 'exports', compiled)(compiledModule, compiledModule.exports);
const {defaultMatrixFilters, germanStateGuidanceFilters, matrixInstruments, matrixRequirements, matrixWorkbook, updateDocumentSelection, evidenceInstruments} = compiledModule.exports;
const allIds = content.instruments.map(i => i.id);
const select = filters => matrixInstruments(content.instruments, filters);

assert.equal(select(defaultMatrixFilters()).length, 97);
const preset = germanStateGuidanceFilters();
const states = select(preset);
assert.equal(states.length, 16);
assert.deepEqual(states.map(i => i.country.replace('Germany — ', '')).sort(), content.states.map(s => s.name).sort());
assert.ok(states.every(i => i.type.startsWith('Recommendation')));
assert.ok(!states.some(i => ['G-NW-MSB', 'G-NW-LDI', 'G-KMK', 'G-DSK'].includes(i.id)));
assert.equal(preset.view, 'instruments');

const twoCountries = {...defaultMatrixFilters(), countries: ['Germany', 'UK']};
assert.deepEqual(select(twoCountries).map(i => i.id), content.instruments.filter(i => /^(Germany|UK)/.test(i.country)).map(i => i.id));
assert.equal(select({...twoCountries, countries: []}).length, 0);
assert.equal(select({...twoCountries, documentIds: []}).length, 0);
assert.equal(select({...preset, countries: ['UK']}).length, 0);
assert.equal(select({...preset, type: 'Law & regulatory rules'}).length, 0);
assert.equal(select({...preset, view: 'overview'}).length, 16, 'Switching view preserves the scope');
assert.deepEqual(select({...twoCountries, documentIds: ['DE-01', 'UK-01', 'US-01']}).map(i => i.id), ['DE-01', 'UK-01']);

const afterRemoval = updateDocumentSelection(preset.documentIds, allIds, ['G-BY'], false);
assert.equal(afterRemoval.length, 15);
assert.ok(!afterRemoval.includes('G-BY'));
assert.deepEqual(updateDocumentSelection(afterRemoval, allIds, ['G-BY'], true), preset.documentIds);
assert.deepEqual(updateDocumentSelection([], allIds, ['G-BY', 'G-BE'], true), ['G-BY', 'G-BE']);
assert.equal(updateDocumentSelection(null, allIds, ['G-BY'], false).length, 96);
assert.deepEqual(updateDocumentSelection(['DE-01', 'UK-01'], allIds, ['UK-01'], false), ['DE-01'], 'Bulk deselection preserves hidden choices');

const requirements = matrixRequirements(content.requirements, 'All topics', '');
assert.equal(requirements.length, 60);
const topic = requirements[0].category;
assert.ok(matrixRequirements(requirements, topic, '').every(r => r.category === topic));
assert.deepEqual(matrixRequirements(requirements, 'All topics', '  '+requirements[0].id+'  ').map(r => r.id), [requirements[0].id]);
assert.equal(matrixRequirements(requirements, 'All topics', 'no-such-requirement-xyz').length, 0);

const ids = states.map(i => i.id);
const workbook = matrixWorkbook(requirements, states, content.meta.reviewDate, 'Germany');
assert.equal(workbook.columns.length, 19);
assert.equal(workbook.rows.length, 60);
assert.deepEqual(workbook.sources.map(i => i.id), ids);
assert.match(workbook.note, /document/);
requirements.forEach((requirement, row) => {
  const yesIds = ids.filter(id => requirement.cells.some(cell => cell.instrumentId === id && cell.value === 'Yes'));
  const evidence = evidenceInstruments(content.instruments, requirement, {country: 'Germany', instrumentIds: ids});
  assert.deepEqual(evidence.map(i => i.id), yesIds, 'Evidence must match the filtered country count');
  assert.equal(workbook.rows[row].length, 19);
  assert.equal(workbook.rows[row].slice(3).filter(value => value === 'Yes').length, evidence.length);
  assert.deepEqual(evidenceInstruments(content.instruments, requirement, {country: 'Germany', instrumentIds: []}), []);
  for (const instrument of states) {
    assert.deepEqual(evidenceInstruments(content.instruments, requirement, {country: 'Germany', instrumentIds: ids, instrumentId: instrument.id}).map(i => i.id), [instrument.id], 'Individual cells retain notes for both Yes and No');
  }
});
const reduced = select({...preset, documentIds: afterRemoval});
assert.equal(matrixWorkbook(requirements, reduced, content.meta.reviewDate, 'Germany').columns.length, 18);
assert.equal(select(defaultMatrixFilters()).length, 97, 'Reset restores all documents');
console.log('Matrix filters passed: 16-state preset, multi-country selection, document intersection, bulk selection, empty states, scoped evidence and export.');

'use client';

import {useState} from 'react';
import {ArrowRight, Check, ChevronRight, FileText, Globe2, Info, Layers3, LayoutGrid, Link2, ListFilter, Search, Table2, X} from 'lucide-react';
import {content} from '@/lib/content';
import {defaultMatrixFilters, germanStateGuidanceFilters, MATRIX_COUNTRIES, matrixInstruments, matrixRequirements, matrixWorkbook, updateDocumentSelection, type MatrixFilters} from '@/lib/matrix-filters';
import type {EvidenceSelection} from '@/app/page';
import {Flag, labels} from './library-shared';
import {ExcelDownload} from './ExcelDownload';

type Props = {
  filters: MatrixFilters;
  setFilters: (filters: MatrixFilters) => void;
  query: string;
  setQuery: (query: string) => void;
  onEvidence: (selection: EvidenceSelection) => void;
};

export function RequirementMatrix({filters, setFilters, query, setQuery, onEvidence}: Props) {
  const [documentQuery, setDocumentQuery] = useState('');
  const instruments = matrixInstruments(content.instruments, filters);
  const availableDocuments = matrixInstruments(content.instruments, {...filters, documentIds: null});
  const shownDocuments = availableDocuments.filter(i => `${i.id} ${i.title} ${i.country}`.toLowerCase().includes(documentQuery.trim().toLowerCase()));
  const requirements = matrixRequirements(content.requirements, filters.category, query);
  const countries = MATRIX_COUNTRIES.filter(country => filters.countries.includes(country));
  const country = countries.length === 1 ? countries[0] : 'All';
  const scope = countries.map(c => labels[c]).join(', ') || 'No countries selected';
  const instrumentIds = instruments.map(i => i.id);
  const workbook = matrixWorkbook(requirements, instruments, content.meta.reviewDate, scope);
  const {view} = filters;

  function update(values: Partial<MatrixFilters>) {setFilters({...filters, ...values});}
  function selectDocuments(ids: string[], include: boolean) {
    update({documentIds: updateDocumentSelection(filters.documentIds, content.instruments.map(i => i.id), ids, include)});
  }
  function reset() {setFilters(defaultMatrixFilters()); setQuery(''); setDocumentQuery('');}
  function selectStates() {setFilters(germanStateGuidanceFilters()); setQuery(''); setDocumentQuery('');}

  return <>
    <div className="metrics">{[
      {icon: Table2, value: content.requirements.length, label: 'Requirements'},
      {icon: Layers3, value: content.instruments.length, label: 'Instruments mapped'},
      {icon: Globe2, value: MATRIX_COUNTRIES.length, label: 'Jurisdictions'},
      {icon: Link2, value: content.sources.length, label: 'Source links'},
    ].map(m => <div key={m.label}><span className="metric-icon"><m.icon size={20}/></span><div><strong>{m.value}</strong><span>{m.label}</span></div></div>)}</div>

    <section className="panel matrix-filter-panel" aria-label="Matrix filters">
      <div className="matrix-filter-heading"><div><ListFilter size={17}/><h2>Filter the matrix</h2></div><button className="text-button" onClick={reset}>Reset all filters</button></div>
      <fieldset className="matrix-countries"><legend>Countries <span>Choose one or more</span></legend><div>
        {MATRIX_COUNTRIES.map(c => <label key={c} className={'matrix-country-choice '+(countries.includes(c) ? 'selected' : '')}>
          <input type="checkbox" checked={countries.includes(c)} onChange={e => update({countries: e.target.checked ? [...countries, c] : countries.filter(item => item !== c)})}/><Flag country={c}/>{labels[c]}
        </label>)}
        <button className="text-button" onClick={() => update({countries: [...MATRIX_COUNTRIES]})}>All countries</button>
      </div></fieldset>
      <div className="matrix-preset"><div><strong>Compare the Bundesländer</strong><span>One reviewed KI guidance entry per German state.</span></div><button className="button" onClick={selectStates}><Table2 size={15}/>16 Bundesländer KI guidelines</button></div>
      <details className="matrix-document-picker">
        <summary><FileText size={16}/><span>Documents included</span><b>{instruments.length} of {availableDocuments.length}</b></summary>
        <div className="matrix-document-content">
          <p>Choose the documents to include as matrix columns. Country and instrument-type filters also apply.</p>
          <div className="search-field"><Search size={17}/><input aria-label="Search matrix documents" placeholder="Search document title, ID or Bundesland…" value={documentQuery} onChange={e => setDocumentQuery(e.target.value)}/>{documentQuery && <button aria-label="Clear document search" onClick={() => setDocumentQuery('')}><X size={14}/></button>}</div>
          <div className="matrix-document-actions">
            <button className="text-button" disabled={!shownDocuments.length} onClick={() => selectDocuments(shownDocuments.map(i => i.id), true)}>Select shown</button>
            <button className="text-button" disabled={!shownDocuments.length} onClick={() => selectDocuments(shownDocuments.map(i => i.id), false)}>Deselect shown</button>
            <button className="text-button" onClick={() => update({documentIds: null})}>Use all documents</button>
            <button className="text-button" onClick={() => update({documentIds: []})}>Clear selection</button>
          </div>
          <div className="matrix-document-list" role="group" aria-label="Documents to include">
            {shownDocuments.map(i => <label className="matrix-document-choice" key={i.id}>
              <input type="checkbox" checked={filters.documentIds === null || filters.documentIds.includes(i.id)} onChange={e => selectDocuments([i.id], e.target.checked)}/>
              <span><small>{i.id} · {i.country}</small><strong>{i.title}</strong></span>
            </label>)}
            {!shownDocuments.length && <p className="matrix-document-empty">No documents match. Adjust the document search, countries or instrument type.</p>}
          </div>
          <p className="matrix-document-hint">{shownDocuments.length} documents shown in this list. Searching the list does not change your selection.</p>
        </div>
      </details>
    </section>

    <section className="panel matrix-panel">
      <div className="panel-toolbar"><div className="search-field"><Search size={17}/><input aria-label="Search requirements" placeholder="Search requirements…" value={query} onChange={e => setQuery(e.target.value)}/>{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={14}/></button>}</div>
        <label className="select-wrap"><ListFilter size={15}/><select aria-label="Filter topic" value={filters.category} onChange={e => update({category: e.target.value})}><option>All topics</option>{content.categories.map(c => <option key={c}>{c}</option>)}</select></label>
        {!!instruments.length && !!requirements.length && <ExcelDownload table={workbook} filename="gradias-requirements-filtered" label="Export (Excel)"/>}
      </div>
      <div className="matrix-options"><span role="status"><b>{requirements.length}</b> requirements <span className="muted">· {instruments.length} documents in scope</span></span><div className="segmented"><button aria-pressed={view === 'overview'} className={view === 'overview' ? 'selected' : ''} onClick={() => update({view: 'overview'})}><LayoutGrid size={14}/>By country</button><button aria-pressed={view === 'instruments'} className={view === 'instruments' ? 'selected' : ''} onClick={() => update({view: 'instruments'})}><Table2 size={14}/>By instrument</button></div></div>
      <div className="instrument-filters"><label>Instrument type <select aria-label="Instrument type" value={filters.type} onChange={e => update({type: e.target.value as MatrixFilters['type']})}><option>All types</option><option>Law & regulatory rules</option><option>Guidance</option></select></label><span>{view === 'instruments' ? 'Scroll horizontally. Select any cell for its source note.' : 'Counts and evidence use only the selected documents.'}</span></div>
      {!instruments.length ? <div className="empty-state" role="status"><FileText size={24}/><h3>No documents in scope</h3><p>Select at least one country and document, or change the instrument type.</p><button className="button" onClick={reset}>Reset all filters</button></div> :
        !requirements.length ? <div className="empty-state" role="status"><Search size={24}/><h3>No matching requirements</h3><p>Try another term or clear the topic filter.</p><button className="button" onClick={() => {setQuery(''); update({category: 'All topics'});}}>Clear requirement filters</button></div> :
        <div className={'matrix-scroll '+view}><table className="matrix-table"><caption className="matrix-caption">{scope} · {instruments.length} selected documents</caption><thead><tr><th className="requirement-col" scope="col">Requirement</th>
          {view === 'overview' ? countries.map(c => <th scope="col" key={c}><div className="table-country"><Flag country={c}/>{labels[c]}</div><small>Selected documents stating this</small></th>) : instruments.map(i => <th scope="col" key={i.id} title={i.title+'\n'+i.type+'\n'+i.timingDetail}><span className="instrument-region">{i.country.replace(/^Germany — /, '')}</span><span className="instrument-id">{i.id}</span><span className="instrument-name">{i.title}</span><small className={/Future|Phased/.test(i.timing) ? 'future' : ''}>{i.type.startsWith('Recommendation') ? 'Guidance' : /Future|Phased/.test(i.timing) ? 'Phased / future' : 'Law / rules'}</small></th>)}
        </tr></thead><tbody>{requirements.map(r => <tr key={r.id}>
          <th scope="row"><button className="requirement-button" onClick={() => onEvidence({requirement: r, country, instrumentIds, scopeLabel: scope})}><span className="row-id">{r.id}</span><span><strong>{r.title}</strong><small>{r.category}</small></span><ChevronRight size={15}/></button></th>
          {view === 'overview' ? countries.map(c => {
            const list = instruments.filter(i => i.country.startsWith(c));
            const ids = list.map(i => i.id);
            const n = r.cells.filter(cell => cell.value === 'Yes' && ids.includes(cell.instrumentId)).length;
            return <td key={c}><button className={'count-cell '+(n ? 'has-evidence' : '')} onClick={() => onEvidence({requirement: r, country: c, instrumentIds: ids})} aria-label={r.id+' '+c+': '+n+' of '+list.length+' selected documents state this requirement'}><span>{n ? <Check size={14}/> : <span>—</span>}<b>{n}</b><small>of {list.length}</small></span><span className="evidence-label">View evidence <ArrowRight size={12}/></span></button></td>;
          }) : instruments.map(i => {
            const cell = r.cells.find(c => c.instrumentId === i.id)!;
            return <td key={i.id}><button className={'binary-cell '+(cell.value === 'Yes' ? 'yes' : 'no')} title={cell.note || 'Not stated in the reviewed provisions. No does not mean permission.'} aria-label={r.id+', '+i.id+': '+cell.value+'. Open source note.'} onClick={() => onEvidence({requirement: r, country, instrumentIds, instrumentId: i.id, scopeLabel: i.country})}>{cell.value === 'Yes' && <Check size={12}/>} {cell.value}</button></td>;
          })}
        </tr>)}</tbody></table></div>}
      <div className="matrix-footnote"><Info size={15}/><span><b>“Yes” means stated in the source.</b> It does not confirm applicability or compliance. “No” is not permission. Guidance and future duties retain their limits.</span></div>
    </section>
  </>;
}

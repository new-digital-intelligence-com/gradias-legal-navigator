'use client';
import {useState} from 'react';
import {FileText,ExternalLink,Download} from 'lucide-react';
import {officeScheme} from '@/lib/document-links';

export function DocumentPreview({src,href,title,compact=false,office=false}:{src?:string;href:string;title:string;compact?:boolean;office?:boolean}){
 const [failed,setFailed]=useState(false);
 return <a className={'document-preview'+(compact?' compact':'')} href={href} target="_blank" rel="noopener noreferrer" onClick={e=>{const scheme=office&&officeScheme(href);if(scheme){e.preventDefault();window.location.href=`${scheme}:ofv|u|${window.location.origin}${href}`;}}} aria-label={title+' öffnen'}>{src&&!failed?<img src={src} alt={'Dokumentvorschau: '+title} loading="lazy" onError={()=>setFailed(true)}/>:<span className="preview-unavailable"><FileText size={28}/><span>Vorschau nicht verfügbar</span></span>}<span className="preview-open"><ExternalLink size={13}/>Öffnen</span></a>;
}
export function StaticDocumentPreview({url,title,compact=true}:{url:string;title:string;compact?:boolean}){
 const path=url.split('#')[0],page=url.match(/#page=(\d+)/)?.[1];
 // Generated from the first page of the actual archived file, never a mock cover.
 const src='/previews'+path+(page?'-p'+page:'')+'.jpg';
 return <DocumentPreview src={src} href={url} title={title} compact={compact} office/>;
}
export function StaticOfficeLink({url,filename}:{url:string;filename:string}){
 const scheme=officeScheme(filename),[origin,setOrigin]=useState('');
 return <span className="document-open-actions">{scheme?<a className="button subtle" href={origin?`${scheme}:ofv|u|${origin}${url}`:url} onClick={e=>{if(!origin){e.preventDefault();setOrigin(window.location.origin);window.location.href=`${scheme}:ofv|u|${window.location.origin}${url}`;}}}><ExternalLink size={14}/>{scheme==='ms-word'?'In Word öffnen':scheme==='ms-excel'?'In Excel öffnen':'In PowerPoint öffnen'}</a>:<a className="button subtle" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/>{/\.pdf$/i.test(filename)?'PDF öffnen':'Datei öffnen'}</a>}<a href={url} download={filename}><Download size={14}/>Download</a></span>;
}

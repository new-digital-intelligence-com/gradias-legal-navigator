export function editorUrl(file:{id:string;mimeType:string;webViewLink?:string}){
 const kind=file.mimeType==='application/vnd.google-apps.document'?'document':file.mimeType==='application/vnd.google-apps.spreadsheet'?'spreadsheets':file.mimeType==='application/vnd.google-apps.presentation'?'presentation':null;
 if(kind)return `https://docs.google.com/${kind}/d/${encodeURIComponent(file.id)}/edit`;
 if(file.webViewLink){try{const u=new URL(file.webViewLink);if(u.protocol==='https:'&&['drive.google.com','docs.google.com'].includes(u.hostname))return u.href;}catch{}}
 return `https://drive.google.com/file/d/${encodeURIComponent(file.id)}/view`;
}
export function editorLabel(mime:string){return mime.includes('google-apps.document')?'In Google Docs öffnen':mime.includes('google-apps.spreadsheet')?'In Google Sheets öffnen':mime.includes('google-apps.presentation')?'In Google Slides öffnen':mime.includes('wordprocessingml')?'Word-Datei öffnen':mime.includes('spreadsheetml')?'Excel-Datei öffnen':mime.includes('presentationml')?'PowerPoint-Datei öffnen':mime==='application/pdf'?'PDF öffnen':'Datei öffnen';}
export function officeScheme(filename:string){return /\.(docx?|odt)$/i.test(filename)?'ms-word':/\.(xlsx?|csv)$/i.test(filename)?'ms-excel':/\.(pptx?)$/i.test(filename)?'ms-powerpoint':null;}

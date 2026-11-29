import {z} from 'zod';
import {driveFolder} from './drive-config';
import {DriveError,googleDriveFetch,folderMetadata,authorizedFile} from './google-drive';

const id=z.string().regex(/^[A-Za-z0-9_-]{10,200}$/);
export const folderKeys=['research','internal','opinions','competitors'] as const;
export type FolderKey=typeof folderKeys[number];
const folder=z.object({id,path:z.string().trim().min(1).max(200)}).strict();
export const settingsSchema=z.object({version:z.literal(1),folders:z.object({research:folder,internal:folder,opinions:folder,competitors:folder}).strict(),summaryFileId:id.nullable(),opinionFileId:id.nullable()}).strict();
export type LibrarySettings=z.infer<typeof settingsSchema>;
export const SETTINGS_FILE_ID='146rVzJRZHmR9nBIzaiInbFzF9OIz_iTe';
export function defaultSettings():LibrarySettings{return {version:1,folders:{research:{id:driveFolder().id,path:driveFolder().path},internal:{id:'1AaP8APWTN9l9_tsA_Y0Tmx6wdgjKgOFj',path:'12 Legal and Regulatory / Rechtlich erforderliche Dokumente'},opinions:{id:'1Aew9sG1LQlCIuzNdQVnJN9aYjrBfATUP',path:'Rechtlich erforderliche Dokumente / Gutachten Ulf Böse – 27.11.2026'},competitors:{id:'1zyYQ1segpSDIybNlU2QUNqhFQ40Ic5pp',path:'Data Privacy Research / Competitors Positioning'}},summaryFileId:null,opinionFileId:null};}
export function isAdmin(email:string){return (process.env.ADMIN_EMAILS||'michael.burian@new-digital-intelligence.com').split(',').map(s=>s.trim().toLowerCase()).includes(email.toLowerCase());}
export function parseFolderKey(value:string|null):FolderKey{if(value===null)return 'research';if(!folderKeys.includes(value as FolderKey))throw new DriveError('Unbekannte Dokumentenablage.',400);return value as FolderKey;}
export function folderWithUrl(value:{id:string;path:string}){return {...value,url:`https://drive.google.com/drive/folders/${value.id}`};}
export async function readSettings(token:string):Promise<LibrarySettings>{
 const fileId=process.env.LIBRARY_SETTINGS_FILE_ID||SETTINGS_FILE_ID;
 const data=await googleDriveFetch<unknown>(token,`/files/${fileId}?alt=media&supportsAllDrives=true`);
 const parsed=settingsSchema.safeParse(data);if(!parsed.success)throw new DriveError('Die gespeicherten Ordnereinstellungen sind ungültig.',503);return parsed.data;
}
export async function saveSettings(token:string,value:unknown){
 const parsed=settingsSchema.safeParse(value);if(!parsed.success)throw new DriveError('Bitte gültige Ordner-IDs und Bezeichnungen eingeben.',400);
 for(const value of Object.values(parsed.data.folders)){const root=await folderMetadata(token,value.id);if(root.mimeType!=='application/vnd.google-apps.folder'||root.capabilities?.canListChildren===false)throw new DriveError('Ein konfigurierter Ordner ist nicht zugänglich.',403);}
 for(const [key,mime] of [['summaryFileId','application/json'],['opinionFileId','application/pdf']] as const){const fileId=parsed.data[key];if(fileId){const file=await authorizedFile(token,fileId,parsed.data.folders.opinions.id);if(file.mimeType!==mime)throw new DriveError('Die Management-Quellen müssen eine JSON-Datei und ein PDF sein.',400);}}
 const fileId=process.env.LIBRARY_SETTINGS_FILE_ID||SETTINGS_FILE_ID;
 const response=await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media&supportsAllDrives=true`,{method:'PATCH',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(parsed.data),cache:'no-store',signal:AbortSignal.timeout(20_000)});
 if(!response.ok)throw new DriveError('Einstellungen konnten nicht in Google Drive gespeichert werden.',response.status===403?403:502);
 return parsed.data;
}

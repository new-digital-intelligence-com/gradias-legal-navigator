import {googleSession} from '@/lib/google-session';
import {readSettings} from '@/lib/library-settings';
import {authorizedFile,DriveError} from '@/lib/google-drive';
import {privateJson as json} from '@/lib/api-response';
export const dynamic='force-dynamic';
export async function GET(request:Request){let setCookie:string|undefined;try{
 const auth=await googleSession(request);setCookie=auth.setCookie;if(!auth.session)return json({error:'Bitte zuerst mit Google anmelden.'},401,setCookie);
 const settings=await readSettings(auth.session.accessToken);if(!settings.opinionFileId)return json({error:'Gutachten noch nicht eingerichtet.'},404,setCookie);
 const file=await authorizedFile(auth.session.accessToken,settings.opinionFileId,settings.folders.opinions.id);if(file.mimeType!=='application/pdf'||file.capabilities?.canDownload===false)throw new DriveError('PDF kann nicht geöffnet werden.',403);
 const response=await fetch(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media&supportsAllDrives=true`,{headers:{Authorization:`Bearer ${auth.session.accessToken}`},cache:'no-store',signal:AbortSignal.timeout(20_000)});if(!response.ok)throw new DriveError('Gutachten nicht verfügbar.',502);
 return new Response(response.body,{headers:{'Content-Type':'application/pdf','Content-Disposition':'inline; filename="Gradias-Rechtsgutachten.pdf"','Cache-Control':'private, no-store',Vary:'Cookie','X-Content-Type-Options':'nosniff',...(setCookie?{'Set-Cookie':setCookie}:{})}});
 }catch(e){return json({error:e instanceof DriveError?e.message:'Gutachten nicht verfügbar.'},e instanceof DriveError?e.status:502,setCookie);}}

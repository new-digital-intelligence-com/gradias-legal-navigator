import {googleSession} from '@/lib/google-session';
import {readSettings,parseFolderKey} from '@/lib/library-settings';
import {authorizedFile,DriveError} from '@/lib/google-drive';
import {privateJson as json} from '@/lib/api-response';
export const dynamic='force-dynamic';
export async function GET(request:Request){let setCookie:string|undefined;try{
 const auth=await googleSession(request);setCookie=auth.setCookie;if(!auth.session)return json({error:'Anmeldung erforderlich.'},401,setCookie);
 const params=new URL(request.url).searchParams,settings=await readSettings(auth.session.accessToken),key=parseFolderKey(params.get('collection'));
 const file=await authorizedFile(auth.session.accessToken,params.get('id')||'',settings.folders[key].id);
 if(!file.thumbnailLink)return json({error:'Keine Vorschau verfügbar.'},404,setCookie);
 const url=new URL(file.thumbnailLink);if(url.protocol!=='https:'||!(url.hostname.endsWith('.googleusercontent.com')||url.hostname==='lh3.google.com'))throw new DriveError('Ungültige Vorschauadresse.',502);
 const response=await fetch(url,{headers:{Authorization:`Bearer ${auth.session.accessToken}`},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15_000)});
 const mime=response.headers.get('content-type')||'';if(!response.ok||!/^image\/(png|jpeg|webp|gif)(;|$)/.test(mime))return json({error:'Vorschau nicht verfügbar.'},404,setCookie);
 const bytes=await response.arrayBuffer();if(bytes.byteLength>5*1024*1024)throw new DriveError('Vorschau zu groß.',502);
 return new Response(bytes,{headers:{'Content-Type':mime,'Cache-Control':'private, no-store',Vary:'Cookie','X-Content-Type-Options':'nosniff',...(setCookie?{'Set-Cookie':setCookie}:{})}});
 }catch(e){return json({error:e instanceof DriveError?e.message:'Vorschau nicht verfügbar.'},e instanceof DriveError?e.status:502,setCookie);}}

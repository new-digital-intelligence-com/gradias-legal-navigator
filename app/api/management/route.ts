import {googleSession} from '@/lib/google-session';
import {readSettings,folderWithUrl} from '@/lib/library-settings';
import {authorizedFile,googleDriveFetch,DriveError} from '@/lib/google-drive';
import {summarySchema} from '@/lib/management-schema';
import {privateJson as json} from '@/lib/api-response';
export const dynamic='force-dynamic';
export async function GET(request:Request){let setCookie:string|undefined;try{
 const auth=await googleSession(request);setCookie=auth.setCookie;if(!auth.session)return json({connected:false},200,setCookie);
 const settings=await readSettings(auth.session.accessToken);if(!settings.summaryFileId)return json({connected:true,error:'Die Management-Zusammenfassung ist noch nicht eingerichtet.'},503,setCookie);
 await authorizedFile(auth.session.accessToken,settings.summaryFileId,settings.folders.opinions.id);
 const data=summarySchema.parse(await googleDriveFetch<unknown>(auth.session.accessToken,`/files/${settings.summaryFileId}?alt=media&supportsAllDrives=true`));
 return json({connected:true,summary:data,folder:folderWithUrl(settings.folders.opinions)},200,setCookie);
 }catch(e){return json({error:e instanceof DriveError?e.message:'Die Management-Zusammenfassung konnte nicht geladen werden.'},e instanceof DriveError?e.status:502,setCookie);}}

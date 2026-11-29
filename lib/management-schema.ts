import {z} from 'zod';
const link=z.object({label:z.string().max(180),url:z.string().max(2000).refine(s=>/^https:\/\//.test(s)||/^\/api\/management\/opinion(?:#page=\d+)?$/.test(s))});
export const summarySchema=z.object({title:z.string().max(200),date:z.string().max(40),author:z.string().max(200),intro:z.string().max(2000),sections:z.array(z.object({id:z.string().regex(/^[a-z0-9-]+$/),title:z.string().max(200),label:z.string().max(100),tone:z.enum(['blue','green','amber']),paragraphs:z.array(z.string().max(5000)).max(12),links:z.array(link).max(15)})).max(20),sources:z.array(link).max(30)});
export type ManagementSummary=z.infer<typeof summarySchema>;

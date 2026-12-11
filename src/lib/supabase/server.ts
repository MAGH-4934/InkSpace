import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";
export async function createClient() {
 const {url,anonKey}=getSupabaseEnv(); const store=await cookies();
 return createServerClient(url,anonKey,{cookies:{getAll(){return store.getAll()},setAll(items){try{items.forEach(({name,value,options})=>store.set(name,value,options))}catch{}}}});
}
export function createAdminClient(){const {url}=getSupabaseEnv();const key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!key)throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");return createSupabaseClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}})}

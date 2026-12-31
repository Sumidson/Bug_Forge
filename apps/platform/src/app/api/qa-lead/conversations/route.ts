import { createClient } from "@/lib/supabase/server";
import { jsonError } from "@/lib/qa-lead/usage";
export async function GET(){
 const supabase=await createClient();
 if(!supabase) return jsonError("Authentication service unavailable.",503);
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) return jsonError("Sign in required.",401);
 const {data,error}=await supabase.from("qa_lead_conversations").select("id,title,updated_at").eq("user_id",user.id).order("updated_at",{ascending:false}).limit(20);
 if(error) return jsonError("Could not load conversation history.",503);
 return Response.json({conversations:data??[]});
}

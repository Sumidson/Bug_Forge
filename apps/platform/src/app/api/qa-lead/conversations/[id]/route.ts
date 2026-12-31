import { createClient } from "@/lib/supabase/server";
import { jsonError } from "@/lib/qa-lead/usage";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const supabase=await createClient();
 if(!supabase) return jsonError("Authentication service unavailable.",503);
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) return jsonError("Sign in required.",401);
 const {data:conversation}=await supabase.from("qa_lead_conversations").select("id,title").eq("id",id).eq("user_id",user.id).maybeSingle();
 if(!conversation) return jsonError("Conversation not found.",404);
 const {data,error}=await supabase.from("qa_lead_messages").select("id,role,content,source,created_at").eq("conversation_id",id).eq("user_id",user.id).order("created_at").limit(100);
 if(error) return jsonError("Could not load conversation messages.",503);
 return Response.json({conversation,messages:data??[]});
}

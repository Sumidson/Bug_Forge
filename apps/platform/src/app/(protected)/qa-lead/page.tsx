import type {Metadata} from "next";
import {Sparkles} from "lucide-react";
import {createClient} from "@/lib/supabase/server";
import {MentorChat} from "@/components/workspace/mentor-chat";

export const metadata:Metadata={title:"Virtual QA Lead"};
export default async function QALeadPage(){
 const supabase=await createClient();if(!supabase)return null;
 const {data:{user}}=await supabase.auth.getUser();if(!user)return null;
 const [{data:conversations,error},{data:assignments},{data:profile}]=await Promise.all([
  supabase.from("qa_lead_conversations").select("id,title,updated_at").eq("user_id",user.id).order("updated_at",{ascending:false}).limit(20),
  supabase.from("assignments").select("id,title").eq("user_id",user.id).neq("status","completed").order("created_at").limit(50),
  supabase.from("profiles").select("full_name,qa_experience_level").eq("id",user.id).maybeSingle(),
 ]);
 const name=profile?.full_name?.trim()||user.email?.split("@")[0]||"there";
 return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">GUIDED LEARNING</p><h1>Virtual QA Lead</h1><p className="workspace-subtitle">Welcome, {name}. Ask about testing workflows, reports, test design, and your assignments.</p></div><span className="qa-ai-chip"><Sparkles size={15}/>AI-assisted simulator</span></div><p className="qa-disclosure">This is an AI-assisted learning simulator, not a real human manager. Guidance cannot verify defects, award points, or claim a test passed.</p>{error?<div className="workspace-inline-notice"><p>Conversation history is unavailable. Apply the Phase 3.3 migration and reload.</p></div>:<MentorChat initialConversations={conversations??[]} assignments={assignments??[]} learnerName={name}/>}</div>;
}

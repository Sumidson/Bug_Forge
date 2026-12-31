import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Clock3, ExternalLink, ListChecks } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";
import { AssignmentActions } from "@/components/workspace/assignment-actions";

export const metadata:Metadata={title:"Assignment details"};
export default async function AssignmentDetailsPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=await createClient();if(!supabase)return null;
 const {data:{user}}=await supabase.auth.getUser();if(!user)return null;
 const {data:item,error}=await supabase.from("assignments").select("*").eq("id",id).eq("user_id",user.id).maybeSingle();
 if(error)return <div className="workspace-inline-notice"><p>Assignment data is unavailable. Apply the Phase 3.3 migration.</p></div>;
 if(!item)notFound();const app=practiceApps.find((candidate)=>candidate.code===item.app_code);
 const [{data:submissions},{data:bugs},{data:cases},{data:executions}]=await Promise.all([
  supabase.from("assignment_submissions").select("id,summary,submitted_at,bug_report_id,test_case_id,test_execution_id").eq("assignment_id",item.id).eq("user_id",user.id).order("submitted_at",{ascending:false}),
  supabase.from("bug_reports").select("id,title").order("updated_at",{ascending:false}).limit(50),
  supabase.from("test_cases").select("id,case_key,title").order("updated_at",{ascending:false}).limit(50),
  supabase.from("test_executions").select("id,status,test_case_id").order("created_at",{ascending:false}).limit(50),
 ]);
 return <div className="workspace-page"><div className="workspace-page-heading"><div><Link className="qa-back-link" href="/assignments"><ArrowLeft size={15}/> All assignments</Link><p className="workspace-eyebrow">{app?.name} · {item.app_version} · {item.difficulty}</p><h1>{item.title}</h1><p className="workspace-subtitle">{item.description}</p></div><span className={"qa-status qa-status-"+item.status}>{item.status.replaceAll("_"," ")}</span></div><div className="qa-detail-layout"><section className="qa-detail-card"><div className="qa-assignment-card-meta"><span><Clock3 size={14}/>{item.estimated_minutes} minutes</span><span>{item.category.replaceAll("_"," ")}</span><span>Target by {new Date(item.target_at).toLocaleDateString("en-GB",{timeZone:"UTC"})}</span></div><div className="qa-detail-extra"><h2>Objectives</h2><ul>{item.objectives.map((value:string)=><li key={value}>{value}</li>)}</ul></div><div className="qa-detail-extra"><h2>Instructions</h2><ol className="qa-assignment-instructions">{item.instructions.map((value:string,index:number)=><li key={value}><span>{index+1}</span>{value}</li>)}</ol></div><div className="qa-detail-extra"><h2>Expected deliverables</h2><ul>{item.deliverables.map((value:string)=><li key={value}>{value}</li>)}</ul></div><a className="button button-outline" href={app?.url||"/playground"} target="_blank" rel="noreferrer"><ExternalLink size={15}/>Open {app?.name||"practice app"}<ArrowUpRight size={14}/></a></section><aside className="qa-history-card"><div className="workspace-panel-heading"><h2>Assignment actions</h2><ListChecks size={18}/></div><AssignmentActions id={item.id} status={item.status} bugs={bugs??[]} cases={cases??[]} executions={executions??[]}/><div className="workspace-panel-divider"/><h3>Submission history</h3>{submissions?.length?submissions.map((submission)=><article className="qa-submission-history" key={submission.id}><time>{new Date(submission.submitted_at).toLocaleString()}</time><p>{submission.summary}</p><small>{[submission.bug_report_id&&"Bug report",submission.test_case_id&&"Test case",submission.test_execution_id&&"Execution"].filter(Boolean).join(" · ")||"Summary only"}</small></article>):<p>No submissions yet.</p>}<p className="qa-lifecycle-note"><CheckCircle2 size={14}/>QA review outcomes are controlled outside the learner account.</p></aside></div></div>;
}

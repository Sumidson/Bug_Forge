import { createClient } from "@/lib/supabase/server";
import { jsonError } from "@/lib/qa-lead/usage";

export async function POST(request: Request) {
 const supabase=await createClient();
 if(!supabase) return jsonError("Authentication service unavailable.",503);
 const {data:{user}}=await supabase.auth.getUser();
 if(!user) return jsonError("Sign in required.",401);
 let body:{action?:string;assignmentId?:string;summary?:string;bugReportId?:string|null;testCaseId?:string|null;testExecutionId?:string|null};
 try{body=await request.json();}catch{return jsonError("Send valid JSON.",400);}
 if(typeof body.assignmentId!=="string") return jsonError("Select an assignment.",400);
 if(body.action==="start"){
  const {data,error}=await supabase.rpc("qa_lead_start_assignment",{p_assignment_id:body.assignmentId});
  if(error) return jsonError("This assignment cannot be started from its current status.",409);
  return Response.json({status:data});
 }
 if(body.action==="submit"){
  const ids=[body.bugReportId,body.testCaseId,body.testExecutionId].filter((value)=>Boolean(value));
  if(ids.some((value)=>typeof value!=="string"||!/^[0-9a-f-]{36}$/i.test(value))) return jsonError("A linked QA record is invalid.",400);
  const {data,error}=await supabase.rpc("qa_lead_submit_assignment",{
   p_assignment_id:body.assignmentId,p_summary:typeof body.summary==="string"?body.summary.trim().slice(0,5000):"",
   p_bug_report_id:body.bugReportId||null,p_test_case_id:body.testCaseId||null,p_test_execution_id:body.testExecutionId||null,
  });
  if(error) return jsonError(error.message.includes("linked QA work")?"Add a linked QA record or a summary of at least 20 characters.":"This assignment cannot be submitted from its current status.",409);
  return Response.json({status:data});
 }
 return jsonError("Choose start or submit.",400);
}

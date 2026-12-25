(() => {
"use strict";
const el=(tag,cls,content)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n};
const btn=(cls,label,action)=>{const b=el("button",cls,label);b.type="button";b.onclick=action;return b};
const str=v=>typeof v==="string"?v.trim():"";
const supported=new Set(["single_choice","multiple_choice","rating","yes_no","text"]);
function style(){
 if(document.getElementById("nh-feedback-style"))return;
 const n=el("style");n.id="nh-feedback-style";
 n.textContent=`
 #nh-card.nh-feedback{background:rgba(240,245,230,.96);gap:8px}
 #nh-card .nf-question{font:400 clamp(22px,6.8cqw,30px)/1.18 Georgia,serif;letter-spacing:-.35px;margin:0;overflow-wrap:anywhere;flex-shrink:0}
 .nf-body{display:flex;flex-direction:column;gap:9px;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:1px 2px 4px}
 .nf-options{display:flex;flex-direction:column;gap:6px}
 #nh-stage .nf-option{width:100%;min-height:42px;background:#fdfcf5;border:1px solid #cad8c1;border-radius:8px;padding:9px 12px;color:#284937;text-align:left;font-size:14px;font-weight:600;flex-shrink:0}
 #nh-stage .nf-option[aria-pressed=true]{background:#dce9d0;border-color:#78946b}
 #nh-stage .nf-option:disabled,#nh-stage .nf-submit:disabled{opacity:.55;cursor:default}
 .nf-description,.nf-note,.nf-status{font-size:13px;line-height:1.45;margin:0;color:#4e6856;overflow-wrap:anywhere}
 .nf-status[role=alert]{color:#8a432c}
 .nf-details{font:600 13px/1.4 system-ui,sans-serif;color:#365c43}
 .nf-details summary{cursor:pointer;padding:5px 0}
 #nh-card .nf-input{display:block;width:100%;box-sizing:border-box;resize:vertical;min-height:64px;padding:9px;border:1px solid #c3d0ba;border-radius:8px;background:#fdfcf6;color:#173528;font:14px/1.4 system-ui,sans-serif}
 #nh-stage .nf-submit{width:100%;flex-shrink:0}
 #nh-stage .nf-skip{color:#4d6855;background:transparent;text-decoration:underline;text-underline-offset:3px;font-size:13px;align-self:center;min-height:38px;flex-shrink:0}
 .nf-thanks{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:10px;flex:1 1 auto;overflow:auto}
 @container(height < 650px){#nh-card .nf-question{font-size:21px}.nf-body{gap:6px}#nh-stage .nf-option{min-height:37px;padding:7px 10px}.nf-options{gap:4px}}
 `;
 document.head.append(n)
}
class NestHomeFeedback {
 constructor(journey){this.j=journey;this.state=null;style()}
 close(){this.state=null}
 valid(s){return this.state===s&&this.j.active&&String(this.j.child?.id)===String(s.studentId)}
 visible(s){return this.valid(s)&&this.j.stops[this.j.step]?.feedbackState===s&&this.j.card?.isConnected&&!this.j.card.hidden&&!this.j.dialog?.open&&!document.hidden}
 async load(studentId){
  if(!studentId||String(this.state?.studentId)===String(studentId))return;
  const s={studentId:Number(studentId),question:null,responseId:null,status:"",presenting:null,saving:false,error:"",presentError:false,comments:"",answerText:"",selected:[],commentOpen:false};
  this.state=s;
  try{
   const r=await this.j.request("/feedback_question_get",{method:"POST",body:{student_id:s.studentId}});
   if(!this.valid(s)||!r?.question)return;
   const q=r.question;
   if(!Number.isInteger(Number(q.id))||Number(q.id)<=0||!str(q.question)||!supported.has(q.response_type))return;
   const options=Array.isArray(q.response_options)?q.response_options.filter(o=>o&&o.value!==null&&o.value!==undefined&&["string","number","boolean"].includes(typeof o.value)&&str(o.label)):[];
   if(q.response_type!=="text"&&!options.length)return;
   s.question={...q,response_options:options};
   this.attachCurrent(true)
  }catch(_){/* Feedback is optional and never blocks the journey. */}
 }
 attachCurrent(refresh=false){
  const s=this.state,j=this.j;if(!s?.question||!this.valid(s)||j.mode!=="daily"||j.archiveReturn||j.dayIndex!==0||j.loadingDay||!j.stops?.length||(!j.stops.some(x=>x.type==="intro")))return false;
  if(j.stops.some(x=>x.type==="feedback"))return false;
  if(s.status==="answered"||s.status==="dismissed")return false;
  let at=j.stops.findIndex(x=>x.type==="growthPreview"||x.type==="family");if(at<0)at=j.stops.length;
  j.stops.splice(at,0,{type:"feedback",label:"A little question",title:"A little question",feedbackState:s});
  // Keep the current story in place when the optional chapter arrives asynchronously.
  if(j.step>=at)j.step++;
  if(refresh&&!j.card.hidden){j.place(false);j.renderChapterNav()}
  return true
 }
 questionText(s){
  const q=s.question;
  return q.child_specific?String(q.question).split("{child_name}").join(str(q.child_name)||str(this.j.child?.preferred_name)||str(this.j.child?.name)||"your child"):String(q.question)
 }
 render(card,stop){
  const s=stop.feedbackState;
  if(!s||!this.valid(s)){card.replaceChildren(el("p","nf-note","This question is no longer available."));return}
  this.paint(card,s);
  // Let the actual chapter reach the screen before recording an impression.
  requestAnimationFrame(()=>{
   if(this.visible(s))this.present(s);
   else if(document.hidden&&this.valid(s)){
    document.addEventListener("visibilitychange",()=>{if(this.visible(s))this.present(s)},{once:true});
   }
  })
 }
 repaint(s){if(this.visible(s))this.paint(this.j.card,s)}
 async present(s){
  if(!this.visible(s)||s.responseId||s.presenting||s.presentError||s.status==="answered"||s.status==="dismissed")return;
  s.error="";
  const q=s.question;
  s.presenting=this.j.request("/feedback_question_presented",{method:"POST",body:{question_id:Number(q.id),student_id:s.studentId}});
  try{
   const r=await s.presenting;
   if(!this.valid(s))return;
   if(!r?.success||!Number.isInteger(Number(r.response_id))||Number(r.response_id)<=0||!["presented","answered","dismissed"].includes(r.status))throw Error("Presentation not confirmed");
   s.responseId=Number(r.response_id);s.status=r.status;
   if(r.created)window.NestHomeUsage?.event("feedback_presented",{question_id:Number(q.id)});
  }catch(_){if(this.valid(s)){s.presentError=true;s.error="This question couldn't be opened right now. You can continue your journey."}}
  finally{s.presenting=null;this.repaint(s)}
 }
 async save(s,action,value){
  if(!this.visible(s)||!s.responseId||s.saving||s.status!=="presented")return;
  s.saving=true;s.error="";this.repaint(s);
  const payload={response_id:s.responseId,action};
  if(action==="answered"){
   if(s.question.response_type==="text")payload.answer_text=s.answerText.trim();
   else if(s.question.response_type==="multiple_choice")payload.response={values:s.selected.slice()};
   else payload.response={value};
   if(s.question.allow_comment&&s.comments.trim())payload.comments=s.comments.trim();
  }
  try{
   const r=await this.j.request("/feedback_response_save",{method:"POST",body:payload});
   if(!this.valid(s))return;
   if(!r?.success||r.status!==action)throw Error("Response not confirmed");
   s.status=r.status;
   window.NestHomeUsage?.event(action==="answered"?"feedback_answered":"feedback_dismissed",{question_id:Number(s.question.id)});
   if(action==="dismissed"&&this.visible(s)){this.j.advance(1)}
  }catch(_){if(this.valid(s))s.error="We couldn't save this just now. Please try again, or continue your journey."}
  finally{s.saving=false;this.repaint(s)}
 }
 paint(card,s){
  const q=s.question,finished=s.status==="answered"||s.status==="dismissed",ready=s.status==="presented"&&!!s.responseId&&!s.saving;
  card.replaceChildren(el("small","nh-kicker","A little question"));
  if(finished){
   const body=el("div","nf-thanks");body.append(el("h2","nf-question",s.status==="answered"?"Thank you for sharing.":"No problem."),el("p","nf-note",s.status==="answered"?"Your feedback helps The Little Nest understand and improve your family's experience.":"You can keep exploring your child's journey."));
   body.append(btn("nh-pill nh-primary nf-submit","Continue the journey",()=>this.j.advance(1)));card.append(body);return
  }
  const body=el("div","nf-body");
  // Text fields, disclosure and answer controls must not be captured as journey swipes.
  for(const event of ["pointerdown","pointermove","pointerup","pointercancel","keydown"]){
   body.addEventListener(event,e=>{if(e.target.closest("input,textarea,button,label,summary,details"))e.stopPropagation()})
  }
  body.append(el("h2","nf-question",this.questionText(s)));
  if(str(q.description))body.append(el("p","nf-description",q.description));
  body.append(el("p","nf-note","Optional. Your feedback is shared with The Little Nest head office."));
  if(q.allow_comment){
   const details=el("details","nf-details");details.open=s.commentOpen;details.append(el("summary","","Add a comment (optional)"));
   const input=el("textarea","nf-input");input.rows=2;input.maxLength=2000;input.placeholder="Anything else you'd like to share?";input.setAttribute("aria-label","Optional comment");input.value=s.comments;input.disabled=s.saving;
   input.addEventListener("input",()=>{s.comments=input.value});details.addEventListener("toggle",()=>{s.commentOpen=details.open});details.append(input);body.append(details)
  }
  if(q.response_type==="text"){
   const input=el("textarea","nf-input");input.rows=4;input.maxLength=3000;input.placeholder="Share your thoughts";input.setAttribute("aria-label","Your answer");input.value=s.answerText;input.disabled=!ready;
   const submit=btn("nh-pill nh-primary nf-submit","Send feedback",()=>this.save(s,"answered"));submit.disabled=!ready||!s.answerText.trim();
   input.oninput=()=>{s.answerText=input.value;submit.disabled=!ready||!s.answerText.trim()};body.append(input,submit)
  }else{
   const options=el("div","nf-options"),multiple=q.response_type==="multiple_choice";
   options.setAttribute("role","group");options.setAttribute("aria-label","Answer options");
   const submit=multiple?btn("nh-pill nh-primary nf-submit","Send feedback",()=>this.save(s,"answered")):null;
   if(submit)submit.disabled=!ready||!s.selected.length;
   for(const option of q.response_options){
    const b=btn("nf-option",option.label,()=>{
     if(!ready)return;
     if(multiple){
      const i=s.selected.findIndex(v=>v===option.value);
      if(i>=0)s.selected.splice(i,1);else s.selected.push(option.value);
      b.setAttribute("aria-pressed",String(s.selected.includes(option.value)));submit.disabled=!s.selected.length;
     }else this.save(s,"answered",option.value)
    });
    b.disabled=!ready;if(multiple)b.setAttribute("aria-pressed",String(s.selected.includes(option.value)));options.append(b);
   }
   body.append(options);if(submit)body.append(submit)
  }
  if(s.error){const status=el("p","nf-status",s.error);status.setAttribute("role","alert");body.append(status)}
  else if(!ready){const status=el("p","nf-status",s.saving?"Saving your feedback…":"Opening your question…");status.setAttribute("role","status");body.append(status)}
  if(s.presentError)body.append(btn("nh-pill nf-submit","Try again",()=>{s.presentError=false;s.error="";this.repaint(s);this.present(s)}));
  card.append(body);
  const skip=btn("nf-skip","Skip this question",()=>{if(s.status==="presented"&&s.responseId)this.save(s,"dismissed");else this.j.advance(1)});
  skip.disabled=s.saving||(!ready&&!s.presentError);card.append(skip)
 }
}
window.NestHomeFeedback=NestHomeFeedback;
})();

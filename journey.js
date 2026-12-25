(() => {
"use strict";
const settings = [
["the_little_nest","The Little Nest","birds,butterflies,seeds"],
["secret_garden","The Secret Garden","butterflies,seeds"],
["woodland_trail","The Woodland Trail","leaves,seeds"],
["riverside","The Riverside","birds,dragonflies"],
["sunflower_meadow","The Sunflower Meadow","butterflies,seeds,birds"],
["mountain_village","The Mountain Village","birds,leaves"],
["seaside","The Seaside","birds"],
["bamboo_forest","The Bamboo Forest","leaves"],
["rice_fields","The Rice Fields","birds,dragonflies"],
["sunset_garden","The Sunset Garden","fireflies"]
].map(([slug,name,motion],i)=>({src:"assets/backgrounds/nh_bg_"+String(i+1).padStart(2,"0")+"_"+slug+".webp",name,motion}));
const growthTheme={src:"assets/backgrounds/nh_bg_11_growing_garden.webp",name:"The Growing Garden",motion:"butterflies,birds,leaves"};
const text=v=>typeof v==="string"?v.trim():"";
const arr=v=>Array.isArray(v)?v:[];
const dateString=(value)=>{if(!value)return "";const d=new Date(String(value).slice(0,10)+"T12:00:00");return isNaN(+d)?String(value):d.toLocaleDateString("en-PH",{weekday:"long",month:"long",day:"numeric",year:"numeric"})};
const shortDate=(value)=>{if(!value)return "";const d=new Date(String(value).slice(0,10)+"T12:00:00");return isNaN(+d)?String(value):d.toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"})};
const themeForDay=(day)=>{const group=Number(day.session_attendance_id)||Number(day.attendance_id)||0;return settings[1+((group%(settings.length-1))+(settings.length-1))%(settings.length-1)]};
const safeHTTPS=value=>{try{const u=new URL(value);return u.protocol==="https:"?u.href:""}catch{return ""}};
const el=(tag,cls,content)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(content)e.textContent=content;return e};
const button=(cls,label,action)=>{const b=el("button",cls,label);b.type="button";b.onclick=action;return b};
const icons={next:'<path d="M9 5L16 12L9 19"/>',prev:'<path d="M15 5L8 12L15 19"/>',menu:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 10H21M8 3V7M16 3V7M8 15H10M14 15H16"/>'};
const icon=(name,label,action)=>{const b=button("nh-icon"+(name==="next"?" nh-next":""),"",action);b.setAttribute("aria-label",label);b.title=label;b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';return b};
const titleForChild=c=>text(c.preferred_name)||text(c.name).split(" ")[0]||"Your child";
function buildStops(day,media,child) {
 const c=day.curriculum||{}, stops=[];
 const story=text(c.story_main_text)||text(c.todays_description)||text(c.session_description);
 stops.push({type:"intro",label:dateString(day.attendance_date),title:titleForChild(child)+"’s day",heading:text(c.story_main_heading),copy:story||"Explore the memories from this session."});
 if(text(c.activity_main_text)||text(c.physical_activity)||text(c.lesson_1_title)){
    stops.push({type:"activity",label:"Our little adventures",title:text(c.activity_main_heading)||"What we explored",copy:text(c.activity_main_text)||text(c.physical_activity)||text(c.lesson_1_title)});
 }
 for (const e of arr(day.experiences)){
    const copy=text(e.parent_description)||text(e.experience_summary)||text(e.experience_raw);
    if(copy)stops.push({type:"activity",label:"Also in class",title:text(e.experience_name)||"Another little adventure",copy});
 }
 for (const e of arr(day.moments)){
    if(text(e.moment))stops.push({type:"note",label:"A note from your teacher",title:"A moment to remember",copy:text(e.moment),credit:text(e.teacher_name)||"Your Little Nest teacher"});
 }
 if(text(c.learning_main_text)||text(c.literacy_desc)||text(c.numeracy_desc)||text(c.fine_motor_desc)){
    stops.push({type:"learning",label:"Learning through play",title:text(c.learning_main_heading)||"Little discoveries",copy:text(c.learning_main_text)||text(c.literacy_desc)||text(c.numeracy_desc)||text(c.fine_motor_desc)});
 }
 if(text(c.growth_main_text)||text(c.personal_desc)||text(c.gross_motor_desc)){
    stops.push({type:"growth",label:"Look how I’m growing",title:text(c.growth_main_heading)||"Growing little by little",copy:text(c.growth_main_text)||text(c.personal_desc)||text(c.gross_motor_desc)});
 }
 for(const a of arr(day.awards)){
    if(text(a.title)||text(a.message))stops.push({type:"award",label:"A keepsake • "+(text(a.category)||"Achievement"),title:text(a.title)||"A little milestone",copy:text(a.message)||text(a.category_description)});
 }
 if(text(c.parent_prompt))stops.push({type:"prompt",label:"A little moment at home",title:"Keep the discovery going",copy:text(c.parent_prompt)});
 return stops;
}

class NestHomeExitSurvey {
 constructor(j){this.j=j;this.state=null;this.busy=false;this.prompted=false;this.index=0;this.answers=new Map();this.style()}
 style(){
  if(document.getElementById("nh-exit-style"))return;
  const style=el("style");style.id="nh-exit-style";style.textContent=`
  #nh-stage .nh-exit-feedback-button{display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:none}
  #nh-stage .nh-exit-feedback-button[hidden]{display:none}
  #nh-stage .nh-exit-feedback-button svg{width:17px;height:17px;flex:none}
  @container(width < 455px){#nh-stage .nh-exit-feedback-button svg{display:none}#nh-stage .nh-header:has(.nh-exit-feedback-button:not([hidden])) .nh-growth-header{display:none}}
  @container(width < 355px){#nh-stage .nh-exit-feedback-button svg{display:block}#nh-stage .nh-exit-feedback-button span{display:none}}
  #nh-card.nh-exitSurvey{background:rgba(240,245,230,.97);justify-content:center;gap:14px}
  #nh-stage #nh-modal.nh-exit-prompt,#nh-stage #nh-modal.nh-exit-form{box-sizing:border-box;position:fixed;inset:auto;left:var(--ne-card-left);top:var(--ne-card-top);width:var(--ne-card-width);height:var(--ne-card-height);min-width:0;min-height:0;max-width:none;max-height:none;margin:0;overflow-y:auto;background:#f8faf1;color:#254735;border:1px solid #c4d3b8;border-radius:var(--ne-card-radius,6px);padding:var(--ne-card-padding,20px);box-shadow:0 8px 24px #142b1921;overscroll-behavior:contain}
  #nh-stage #nh-modal.nh-exit-prompt .ne-panel{min-height:100%;justify-content:center}
  #nh-stage #nh-modal.nh-exit-prompt::backdrop,#nh-stage #nh-modal.nh-exit-form::backdrop{background:#17372b80}
  #nh-stage .ne-panel{display:flex;flex-direction:column;gap:14px}
  #nh-stage .ne-panel h2{font:400 26px/1.2 Georgia,serif;margin:0;color:#244735}
  #nh-stage .ne-panel p{font:14px/1.5 system-ui,sans-serif;margin:0}
  #nh-stage .ne-actions{display:flex;flex-wrap:wrap;gap:10px}
  #nh-stage .ne-actions button{flex:1 1 auto}
  #nh-stage .ne-options{display:grid;gap:7px}
  #nh-stage .ne-option{display:block;text-align:left;width:100%;background:#fffdf7;border:1px solid #c5d3bc;border-radius:9px;min-height:42px;padding:10px;color:#254735;font:600 14px/1.35 system-ui,sans-serif}
  #nh-stage .ne-option[aria-pressed=true]{background:#dbe9cb;border-color:#64875a}
  #nh-stage .ne-panel textarea,#nh-stage .ne-panel select{box-sizing:border-box;width:100%;border:1px solid #c5d3bc;background:#fffdf7;color:#254735;border-radius:8px;padding:10px;font:14px/1.4 system-ui,sans-serif}
  #nh-stage .ne-panel textarea{min-height:85px;resize:vertical}
  #nh-stage .ne-panel label{font:600 13px/1.4 system-ui,sans-serif}
  #nh-stage #nh-modal.nh-exit-form{padding:clamp(10px,2.5vw,18px)}
  #nh-stage .nh-exit-form .ne-panel{gap:8px}
  #nh-stage .nh-exit-form .ne-panel h2{font-size:clamp(19px,4.6vw,22px);line-height:1.18}
  #nh-stage .nh-exit-form .ne-panel p{font-size:13px;line-height:1.35}
  #nh-stage .nh-exit-form .ne-options{gap:5px}
  #nh-stage .nh-exit-form .ne-options.ne-many{grid-template-columns:repeat(2,minmax(0,1fr))}
  #nh-stage .nh-exit-form .ne-option{min-height:40px;padding:6px 8px;font-size:13px;line-height:1.2;border-radius:7px;overflow-wrap:anywhere}
  #nh-stage .nh-exit-form .ne-question-count{color:#54705b;font-weight:650}
  #nh-stage .nh-exit-form .ne-actions{gap:6px}
  #nh-stage .nh-exit-form .ne-actions .nh-pill{padding:6px 9px;min-height:40px}
  #nh-stage .nh-exit-form .ne-comment{font-size:13px;color:#345740}
  #nh-stage .nh-exit-form .ne-comment summary{cursor:pointer;font-weight:600;padding:6px 0}
  #nh-stage .nh-exit-form .ne-comment textarea{display:block;margin-top:4px;min-height:54px;padding:7px}
  #nh-stage .nh-exit-form .ne-later{align-self:center;min-height:36px;padding:4px 8px;background:transparent;font-size:12px;font-weight:650;text-decoration:underline;color:#345740}
  #nh-stage .nh-exit-form .ne-status:empty{display:none}
  #nh-stage .ne-panel button:disabled{opacity:.55}
  #nh-stage .ne-status{color:#88523b}
  `;document.head.append(style)
 }
 live(){return this.j.active&&this.j.exitSurvey===this}
 async api(path,body){return this.j.request(path,{method:"POST",body})}
 syncHeader(){const b=this.j.exitFeedbackButton;if(b)b.hidden=!(this.state?.success&&this.state.show_card&&this.state.survey)}
 async load(){try{const r=await this.api("/exit_survey_get",{action:"get"});if(this.live()){this.state=r;this.syncHeader()}}catch(_){/* An unavailable optional survey must not block memories. */}}
 language(){const preferred=this.j.account?.language;return ["en","tl","ceb"].includes(preferred)?preferred:this.state?.survey?.language||"en"}
 copy(){const lang=this.language();return ({
  en:["Your family's experience matters","We would love to hear about your family's time at The Little Nest. Your feedback helps us grow and support more families.","Share my feedback","Maybe later","Family feedback","Question","Continue","Back","Additional thoughts (optional)","Your thoughts","Thank you for sharing your experience.","Language","Please try again.","Share a little feedback before finishing, or return whenever you're ready.","Loading your survey…","Finish"],
  tl:["Mahalaga sa amin ang karanasan ng inyong pamilya","Nais naming marinig ang karanasan ng inyong pamilya sa The Little Nest. Makakatulong ang inyong mga sagot upang mas mapabuti namin ang aming serbisyo.","Ibahagi ang aking saloobin","Sa susunod na lang","Saloobin ng pamilya","Tanong","Magpatuloy","Bumalik","Karagdagang saloobin (opsyonal)","Inyong saloobin","Salamat sa pagbabahagi ng inyong karanasan.","Wika","Pakisubukang muli.","Magbahagi ng kahit isang sagot bago matapos, o bumalik kapag handa na kayo.","Inihahanda ang inyong survey…","Tapusin"],
  ceb:["Importante kanamo ang kasinatian sa inyong pamilya","Gusto namong madungog ang kasinatian sa inyong pamilya sa The Little Nest. Ang inyong mga tubag makatabang kanamo sa pagpalambo sa among serbisyo.","Ipaambit ang akong kasinatian","Sa sunod na lang","Tubag sa pamilya","Pangutana","Padayon","Balik","Dugang nga hunahuna (opsyonal)","Inyong hunahuna","Salamat sa pagpaambit sa inyong kasinatian.","Pinulongan","Palihog sulayi pag-usab.","Ipaambit ang bisan usa ka tubag sa dili pa mahuman, o balik kung andam na kamo.","Giandam ang inyong survey…","Human"]
 })[lang]||["Your family's experience matters","We would love to hear about your family's time at The Little Nest.","Share my feedback","Maybe later","Family feedback","Question","Continue","Back","Additional thoughts (optional)","Your thoughts","Thank you for sharing your experience.","Language","Please try again.","Share a little feedback before finishing, or return whenever you're ready.","Loading your survey…","Finish"]}
 attachFirst(){
  if(!this.state?.show_card||this.j.mode!=="daily"||this.j.dayIndex!==0||this.j.archiveReturn)return;
  if(!this.j.stops.some(s=>s.type==="exitSurvey")){const c=this.copy();this.j.stops.unshift({type:"exitSurvey",label:c[4],title:c[0]})}
 }
 laterLabel(){return ({en:"Save for later",tl:"I-save para sa susunod",ceb:"I-save para sa sunod"})[this.language()]||"Save for later"}
 defer(){if(this.j.dialog.open)this.j.dialog.close();if(this.j.stops[this.j.step]?.type==="exitSurvey")this.j.advance(1)}
 render(card){const c=this.copy();card.append(el("small","nh-kicker",c[4]),el("h2","",c[0]),el("p","nh-copy",c[1]),button("nh-pill nh-primary",c[2],()=>this.open()),button("nh-pill",c[3],()=>this.defer()))}
 align(){
  const card=this.j.card,d=this.j.dialog;if(!card||!d||card.hidden||!d.className.startsWith("nh-exit-"))return;
  const r=card.getBoundingClientRect(),css=getComputedStyle(card);
  for(const [p,v] of [["left",r.left+"px"],["top",r.top+"px"],["width",r.width+"px"],["height",r.height+"px"],["radius",css.borderRadius],["padding",css.padding]])d.style.setProperty("--ne-card-"+p,v);
 }
 shell(cls,title){const d=this.j.dialog;d.className=cls;d.setAttribute("aria-label",title);d.replaceChildren();const panel=el("section","ne-panel");d.append(panel);this.align();if(!d.open)d.showModal();this.align();d.scrollTop=0;this.j.updateMotion();return panel}
 prompt(){
  if(!this.state?.show_popup||this.prompted||!this.live()||this.j.dialog.open)return;
  this.prompted=true;const c=this.copy(),id=this.state.survey.id,p=this.shell("nh-exit-prompt",c[0]);
  p.append(el("h2","",c[0]),el("p","",c[1]),button("nh-pill nh-primary",c[2],()=>this.open()),button("nh-pill",c[3],()=>this.defer()));
  this.state.show_popup=false;this.api("/exit_survey_get",{action:"prompted",survey_id:id}).catch(()=>{});
 }
 async open(){
  if(this.busy||!this.live()||!this.state?.survey)return;
  this.busy=true;const c=this.copy(),id=this.state.survey.id,p=this.shell("nh-exit-form",c[4]);p.append(el("p","",c[14]));
  try{
   const r=await this.api("/exit_survey_get",{action:"open",survey_id:id,language:this.language()});
   if(!this.live()||!p.isConnected)return;
   if(!r.success||!r.survey)throw Error("survey");
   this.state=r;this.syncHeader();this.questions=arr(r.questions);this.answers=new Map(arr(r.responses).map(x=>[x.question_code,x]));
   if(!this.questions.length)throw Error("questions");
   const index=this.questions.findIndex(q=>!this.answers.has(q.question_code));this.index=index<0?0:index;
   this.index=Math.max(0,Math.min(this.index,this.questions.length-1));this.form();
  }catch(_){if(this.live()&&p.isConnected)p.replaceChildren(el("p","ne-status",c[12]),button("nh-pill nh-primary",c[2],()=>this.open()),button("nh-pill",this.laterLabel(),()=>this.defer()))}finally{this.busy=false}
 }
 form(){
  const c=this.copy(),q=this.questions[this.index],saved=this.answers.get(q.question_code),r=saved?.response||{},type=q.response_type,multi=type==="multiple_choice"||type==="multi_select",free=type==="text"||type==="free_text"||type==="open_text",p=this.shell("nh-exit-form",c[4]);
  let selected=multi?arr(r.values).map(Number):r.value===undefined?[]:[Number(r.value)],written=String(r.text||""),comments=String(saved?.comments||""),dirty=false;
  p.append(el("p","ne-question-count",c[5]+" "+(this.index+1)+" / "+this.questions.length),el("h2","",q.question));if(q.description)p.append(el("p","",q.description));
  if(free){
   const t=el("textarea");t.value=written;t.maxLength=4000;t.setAttribute("aria-label",c[9]);t.oninput=()=>{written=t.value;dirty=true};p.append(t)
  }else{
   const opts=el("div","ne-options"+(arr(q.response_options).length>=6?" ne-many":"")),nodes=[];
   const exclusive=q.question_code==="EXIT_002"?[114,198]:q.question_code==="EXIT_004"?[110]:[];
   for(const o of arr(q.response_options)){
    const v=Number(o.value),b=button("ne-option",o.label,()=>{
     if(this.busy)return;
     if(multi){if(selected.includes(v))selected=selected.filter(x=>x!==v);else if(exclusive.includes(v))selected=[v];else selected=[...selected.filter(x=>!exclusive.includes(x)),v]}else selected=[v];
     dirty=true;nodes.forEach(([n,x])=>n.setAttribute("aria-pressed",String(selected.includes(x))))
    });nodes.push([b,v]);b.setAttribute("aria-pressed",String(selected.includes(v)));opts.append(b)
   }p.append(opts)
  }
  if(q.allow_comment){const l=el("details","ne-comment"),t=el("textarea");l.append(el("summary","",c[8]),t);t.value=comments;t.maxLength=4000;t.setAttribute("aria-label",c[8]);t.oninput=()=>{comments=t.value;dirty=true};p.append(l)}
  const status=el("p","ne-status");status.setAttribute("role","status");p.append(status);
  const save=async(force)=>{
   if(!dirty&&(!force||saved))return;
   const answer=free?written.trim().length>0:selected.length>0;
   const response=answer?(free?{text:written.trim()}:multi?{values:selected}:{value:selected[0]}):{};
   const res=await this.api("/exit_survey_response_save",{survey_id:this.state.survey.id,question_id:q.id,action:answer?"answer":"skip",response,comments:comments.trim()});
   if(!res.success)throw Error("save");
   this.answers.set(q.question_code,{question_code:q.question_code,status:res.status,response:res.response,comments:comments.trim()});dirty=false
  };
  const run=async(fn)=>{if(this.busy)return;this.busy=true;const controls=p.querySelectorAll("button,select,textarea");controls.forEach(x=>x.disabled=true);status.textContent="";try{await fn()}catch(_){if(p.isConnected)status.textContent=c[12]}finally{this.busy=false;controls.forEach(x=>x.disabled=false)}};
  const actions=el("div","ne-actions");
  if(this.index>0)actions.append(button("nh-pill",c[7],()=>run(async()=>{await save(false);this.index--;this.form()})));
  actions.append(button("nh-pill nh-primary",this.index===this.questions.length-1?c[15]:c[6],()=>run(async()=>{
   await save(true);if(this.index<this.questions.length-1){this.index++;this.form();return}
   if(![...this.answers.values()].some(a=>a.status==="answered")){status.textContent=c[13];return}
   const result=await this.api("/exit_survey_complete",{survey_id:this.state.survey.id});if(!result.success)throw Error("complete");
   this.state=null;this.syncHeader();this.j.stops=this.j.stops.filter(s=>s.type!=="exitSurvey");this.j.step=Math.max(0,Math.min(this.j.step,this.j.stops.length-1));this.j.render(false);
   p.replaceChildren(el("h2","",c[10]),button("nh-pill nh-primary",c[6],()=>{this.j.dialog.close();this.load().then(()=>{if(this.live()){this.attachFirst();this.j.render(false)}})}))
  })));
  p.append(actions,button("ne-later",this.laterLabel(),()=>run(async()=>{await save(false);this.defer()})))
 }
}

class NestHomeJourney {
 constructor(root,request,onSignOut,onPassword,onReady){this.root=root;this.request=request;this.onSignOut=onSignOut;this.onPassword=onPassword;this.onReady=onReady;this.initialLoading=false;this.rev=0;this.mode="daily";this.daily=null;this.familyReturn=null;this.archiveReturn=null;this.growthModel=null;this.growthCache=null;this.step=0;this.dayIndex=0;this.loadingDay=false;this.media=new Map();this.paintings=new Map();this.children=[];this.days=[];this.active=false;this.reduce=matchMedia("(prefers-reduced-motion: reduce)");this.motionEnabled=!this.reduce.matches;this.resize=()=>{if(this.active){this.place(false);this.fitCard();this.exitSurvey?.align()}};this.key=e=>{if(!this.active||this.dialog?.open)return;if(e.key==="ArrowRight")this.advance(1);else if(e.key==="ArrowLeft")this.advance(-1)};window.addEventListener("resize",this.resize);window.addEventListener("keydown",this.key)}
 async get(path,params={}){const q=new URLSearchParams(params).toString();return this.request(path+(q?"?"+q:""))}
 open(account=null){this.close();this.account=account;this.active=true;this.initialLoading=true;this.root.inert=true;document.body.classList.add("nh-open");this.root.hidden=false;document.querySelector(".layout").hidden=true;this.make();this.loadFamily()}
 close(){clearInterval(this.notificationTimer);this.active=false;this.initialLoading=false;this.root.inert=false;this.album?.close();this.history?.close();this.feedback?.close();this.exitSurvey=null;this.rev++;this.loadingDay=false;this.media.clear();this.paintings.clear();this.children=[];this.days=[];this.child=null;this.account=null;this.parentProfile=null;this.mode="daily";this.daily=null;this.familyReturn=null;this.archiveReturn=null;this.growthModel=null;this.growthCache=null;this.stops=[];if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;if(this.dialog?.open)this.dialog.close();this.root.replaceChildren();this.root.hidden=true;document.body.classList.remove("nh-open");document.querySelector(".layout").hidden=false}
 make(){
  this.root.replaceChildren();
  this.phone=el("div");this.phone.id="nh-phone";
  this.paint=el("img");this.paint.id="nh-paint";this.paint.alt="";this.paint.draggable=false;this.paint.src=settings[0].src;
  this.air=el("canvas");this.air.id="nh-air";this.air.setAttribute("aria-hidden","true");
  this.card=el("article");this.card.id="nh-card";this.card.hidden=true;this.card.setAttribute("aria-live","polite");this.card.tabIndex=0;this.card.setAttribute("aria-label","Session story. Swipe left or right, or use the arrow keys to navigate.");
  const header=el("header","nh-header"),brand=el("div","nh-logo"),mark=el("img","nh-brand-mark"),brandWords=el("div","nh-brand-words");
  mark.src="assets/nh_logo.webp";mark.alt="";mark.draggable=false;mark.setAttribute("aria-hidden","true");brandWords.append(el("span","nh-brand-name","NestHome"),el("span","nh-brand-caption","The Little Nest Playschool"));brand.append(mark,brandWords);header.append(brand);
  const menu=button("nh-header-menu","",()=>this.menu());menu.id="nh-menu";menu.setAttribute("aria-label","Open family and recent days");
  const meta=el("span","nh-header-meta");this.sessionDate=el("time","nh-session-date");this.sessionDate.hidden=true;this.sessionDate.setAttribute("aria-live","polite");
  this.headerLabel=el("span","nh-header-label","Family & days");meta.append(this.sessionDate,this.headerLabel);
  const calendar=el("span","nh-calendar-mark");calendar.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons.menu+'</svg>';menu.append(meta,calendar);this.menuCalendar=calendar;this.menuButton=menu;const tools=el("div","nh-header-tools");tools.append(menu);
  this.growthHeader=el("span","nh-growth-header","My growth");this.growthHeader.hidden=true;tools.append(this.growthHeader);
  this.familyHeader=el("span","nh-growth-header","Your family");this.familyHeader.hidden=true;tools.append(this.familyHeader);
  this.accountButton=button("nh-header-account","Account",()=>this.openAccountMenu());this.accountButton.setAttribute("aria-label","Account settings");this.notificationButton=button("nh-header-account nh-notification-bell","",()=>this.openNotifications());this.notificationButton.setAttribute("aria-label","Notifications");this.notificationButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>';this.notificationBadge=el("span","nh-notification-badge");this.notificationBadge.hidden=true;this.notificationButton.append(this.notificationBadge);this.exitFeedbackButton=button("nh-header-account nh-exit-feedback-button","",()=>this.exitSurvey?.open());this.exitFeedbackButton.hidden=true;this.exitFeedbackButton.setAttribute("aria-label","Share family feedback");this.exitFeedbackButton.title="Feedback";this.exitFeedbackButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.8-4A8.5 8.5 0 1 1 21 11.5Z"/><path d="M9 10h7M9 14h5"/></svg><span>Feedback</span>';tools.append(this.exitFeedbackButton,this.notificationButton,this.accountButton);header.append(tools);
  clearInterval(this.notificationTimer);this.notificationTimer=setInterval(()=>{if(!document.hidden)this.refreshNotifications()},60000);
  this.nav=el("nav","nh-chapter-nav");this.nav.setAttribute("aria-label","Journey chapters");this.nav.hidden=true;
  this.message=el("div","nh-message");this.message.hidden=true;this.dialog=el("dialog");this.dialog.id="nh-modal";
  this.phone.append(this.paint,this.air,header,this.card,this.message,this.nav);this.root.append(this.phone,this.dialog);
  this.album=window.NestHomeAlbum?new window.NestHomeAlbum(this):null;this.history=window.NestHomeHistory?new window.NestHomeHistory(this):null;this.feedback=window.NestHomeFeedback?new window.NestHomeFeedback(this):null;this.exitSurvey=new NestHomeExitSurvey(this);
  let start=null,suppressClick=false;
  this.phone.addEventListener("pointerdown",e=>{
   suppressClick=false;if(e.target.closest(".nh-chapter-nav"))return;const tapped=e.target.closest("button");
   if((tapped&&!tapped.matches(".nh-print"))||this.loadingDay||!this.stops?.length||!e.isPrimary)return;
   start={x:e.clientX,y:e.clientY,tapped};
   if(!tapped)this.phone.setPointerCapture(e.pointerId)
  });
  this.phone.addEventListener("pointermove",e=>{
   if(!start)return;const d=start.x-e.clientX;
   if(Math.abs(d)>Math.abs(start.y-e.clientY)){
    if(start.tapped&&Math.abs(d)>12){suppressClick=true;this.phone.setPointerCapture(e.pointerId)}
    this.place(false,d)
   }
  });
  this.phone.addEventListener("pointerup",e=>{
   if(!start)return;const dx=start.x-e.clientX,dy=start.y-e.clientY,tapped=start.tapped;start=null;
   if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy)){if(tapped)suppressClick=true;this.advance(Math.sign(dx))}
   else this.place(true)
  });
  this.phone.addEventListener("pointercancel",()=>{start=null;this.place(true)});
  this.phone.addEventListener("click",e=>{if(suppressClick){e.preventDefault();e.stopImmediatePropagation();suppressClick=false}},true);
  this.paint.onload=()=>{if(this.active)this.place(false)};
  this.dialog.addEventListener("close",()=>{if(!this.dialog.open){this.album?.close();this.history?.close();this.dialog.replaceChildren();this.updateMotion()}});
  this.dialog.addEventListener("keydown",e=>this.album?.onKey(e));
  this.dialog.addEventListener("cancel",e=>this.album?.onCancel(e));
  this.updateMotion()
 }
 finishOpening(){if(!this.initialLoading)return;this.initialLoading=false;this.root.inert=false;this.onReady?.();this.refreshNotifications();this.exitSurvey?.prompt()}
 status(title,copy,retry){
  this.card.hidden=true;this.nav.hidden=true;this.message.hidden=false;this.message.replaceChildren(el("h2","",title),el("p","",copy));if(retry)this.message.append(button("nh-pill","Try again",retry));
  if(this.mode==="growth"){
   this.nav.hidden=false;this.nav.replaceChildren();
   const line=el("div","nh-nav-line");line.append(this.originButton(),el("span","nh-nav-name","My growth"));this.nav.append(line)
  }
  if(retry)this.finishOpening()
 }
 fail(error,retry){if(error?.status===401){this.onSignOut();return}this.status("Let’s try again","We couldn't open these memories right now.",retry)}
 async loadFamily(){
   const rev=++this.rev;this.status("Opening NestHome","Finding your family's memories…");
   try{const [r]=await Promise.all([this.get("/my_children"),this.exitSurvey.load()]);if(rev!==this.rev||!this.active)return;this.children=arr(r.children);this.parentProfile=r.parent&&typeof r.parent==="object"?r.parent:null;if(!this.children.length){this.openEmptyJourney();return}
   await this.loadChild(this.children[0])}catch(e){if(rev===this.rev&&this.active)this.fail(e,()=>this.loadFamily())}
 }
 async loadChild(child){
   window.NestHomeUsage?.start(child.id);
   const rev=++this.rev;this.child=child;this.mode="daily";this.daily=null;this.familyReturn=null;this.archiveReturn=null;this.growthModel=null;this.growthCache=null;this.setMode("daily");this.days=[];this.day=null;this.dayIndex=0;this.stops=[];this.loadingDay=false;this.media.clear();this.sessionDate.hidden=true;this.status("Opening "+titleForChild(child)+"’s journey","Finding their latest days at the Nest…");this.feedback?.load(child.id);
   try{const r=await this.get("/child_journey",{student_id:child.id});if(rev!==this.rev||!this.active)return;this.child={...child,...r.child,franchise:child.franchise||r.child?.franchise};this.days=arr(r.journey).sort((a,b)=>String(b.attendance_date).localeCompare(String(a.attendance_date))).slice(0,2);
   if(!this.days.length){this.openEmptyJourney();return}this.requestGrowth().catch(()=>{});await this.openDay(0)}
   catch(e){if(rev===this.rev&&this.active)this.fail(e,()=>this.loadChild(child))}
 }
 // Only preload one other recent day. Signed thumbnail URLs stay in memory.
 preloadPainting(theme){
  if(this.paintings.has(theme.src))return this.paintings.get(theme.src);
  const img=new Image();
  const promise=new Promise(resolve=>{img.onload=()=>resolve(img);img.onerror=()=>{this.paintings.delete(theme.src);resolve(null)};img.src=theme.src});
  this.paintings.set(theme.src,promise);return promise
 }
 firstGallery(day){
  const student=this.child.id,key=student+":"+day.attendance_id,now=Date.now(),saved=this.media.get(key);
  if(saved&&saved.until>now)return saved.promise;
  const promise=this.get("/child_media_gallery",{student_id:student,attendance_id:day.attendance_id,page:1}).then(m=>({...m,media:arr(m.media)}));
  const entry={until:now+8*60*1000,promise};this.media.set(key,entry);
  promise.catch(()=>{if(this.media.get(key)===entry)this.media.delete(key)});
  return promise
 }
 paintingForDay(index){return index===0&&!this.archiveReturn?settings[0]:themeForDay(this.days[index])}
 prefetchDay(index){
  const day=this.days[index];if(!day||!this.active)return;
  this.preloadPainting(this.paintingForDay(index));this.firstGallery(day).catch(()=>{})
 }
 async openDay(index,atEnd=false,fromFamilyMenu=false){
  if(!this.days[index]||this.loadingDay||this.mode!=="daily")return;
  if(!fromFamilyMenu)this.familyReturn=null;
  const rev=++this.rev,day=this.days[index],theme=this.paintingForDay(index),wasShowing=!!(this.stops?.length&&!this.card.hidden),changed=wasShowing&&this.dayIndex!==index;
  this.loadingDay=true;
  if(wasShowing){this.sessionDate.setAttribute("aria-busy","true");this.place(false)}
  else this.status(titleForChild(this.child)+"’s day","Opening "+dateString(day.attendance_date)+"…");
  let mediaData={total_media:0,media:[]},mediaFailed=false;
  const art=this.preloadPainting(theme);
  try{mediaData=await this.firstGallery(day)}catch(e){if(rev!==this.rev||!this.active)return;if(e.status===401){this.onSignOut();return}mediaFailed=true}
  // Wait for the new painting while the current day stays on screen.
  await Promise.race([art,new Promise(resolve=>setTimeout(resolve,1800))]);
  if(rev!==this.rev||!this.active)return;
  let outgoing=null;
  if(changed&&!this.reduce.matches&&this.paint.complete){
   this.phone.querySelectorAll(".nh-outgoing").forEach(e=>e.remove());
   outgoing=this.paint.cloneNode(true);outgoing.removeAttribute("id");outgoing.className="nh-outgoing";
   outgoing.style.transition="none";outgoing.style.transform=getComputedStyle(this.paint).transform;
   this.phone.insertBefore(outgoing,this.air)
  }
  this.dayIndex=index;this.day=day;this.theme=theme;this.mediaData=mediaData;this.mediaFailed=mediaFailed;
  this.paint.src=theme.src;
  this.sessionDate.textContent=shortDate(day.attendance_date);this.sessionDate.dateTime=String(day.attendance_date).slice(0,10);this.sessionDate.hidden=false;this.sessionDate.removeAttribute("aria-busy");
  this.stops=buildStops(day,this.mediaData,this.child);
  if(!this.archiveReturn){if(index===0)this.stops.push(this.growthStop());
  if(index===this.days.length-1)this.stops.push(this.familyStop());}
  this.exitSurvey?.attachFirst();
  this.step=atEnd?this.stops.length-1:0;this.loadingDay=false;this.render(false);
  if(changed&&!this.reduce.matches){
   if(outgoing){outgoing.animate([{opacity:1},{opacity:0}],{duration:480,easing:"ease-in-out",fill:"forwards"}).finished.then(()=>outgoing.remove(),()=>outgoing.remove())}
   this.card.animate([{opacity:0},{opacity:1}],{duration:330,delay:120,fill:"backwards"});
   this.sessionDate.animate([{opacity:.25},{opacity:1}],{duration:480,easing:"ease-out"});
  }
  const other=index===0?1:0;this.prefetchDay(other)
 }
 place(smooth,drag=0){if(!this.phone||!this.paint)return;const w=this.phone.clientWidth,h=this.phone.clientHeight,range=Math.max(0,Math.max(w,h*4)-w);const count=Math.max(1,(this.stops?.length||1)-1);const x=Math.max(0,Math.min(range,range*this.step/count+Math.max(-range/count,Math.min(range/count,drag))));this.paint.style.transition=smooth&&!this.reduce.matches?"transform 390ms cubic-bezier(.22,.7,.32,1)":"none";this.paint.style.transform="translate3d("+(-x)+"px,0,0)";if(this.dialog?.open&&this.dialog.className.includes("nh-account-screen")){const accountPaint=this.dialog.querySelector(".nh-account-paint");if(accountPaint)accountPaint.style.transform=this.paint.style.transform}}
 setMode(mode){
  this.mode=mode;
  if(this.menuButton)this.menuButton.hidden=mode==="growth";
  if(this.growthHeader)this.growthHeader.hidden=mode!=="growth";if(this.familyHeader)this.familyHeader.hidden=true;
  this.card.setAttribute("aria-label",(mode==="growth"?"Developmental journey":"Session story")+". Swipe left or right, or use the arrow keys to navigate.");
  this.phone.classList.toggle("nh-development",mode==="growth")
 }
 requestGrowth(){
  const id=String(this.child.id),now=Date.now(),cached=this.growthCache;
  if(cached?.id===id&&cached.until>now)return cached.promise;
  const promise=this.get("/child_growth",{student_id:this.child.id}).then(response=>{
   if(String(response.child?.id)!==id)throw Error("Student unavailable");
   return window.NestHomeGrowth.model(response)
  });
  const entry={id,until:now+5*60*1000,promise};this.growthCache=entry;
  promise.catch(()=>{if(this.growthCache===entry)this.growthCache=null});
  return promise
 }
 growthStop(){return {type:"growthPreview",label:"My growing story",title:"Look how "+titleForChild(this.child)+" has grown"}}
 familyStop(){return {type:"family",label:"NestHome",title:"Your family’s NestHome"}}
 openEmptyJourney(atEnd=false){
  this.theme=settings[0];this.paint.src=this.theme.src;this.day=null;this.dayIndex=0;this.mediaData={total_media:0,media:[]};
  this.stops=this.child?[{type:"intro",label:"My story",title:titleForChild(this.child)+"’s journey is beginning",copy:"Memories will appear here after attended sessions."},this.growthStop(),this.familyStop()]:[this.familyStop()];
  this.exitSurvey?.attachFirst();
  this.step=atEnd?this.stops.length-1:0;this.loadingDay=false;this.render(false)
 }
 renderGrowthPreview(s){
  this.card.append(el("small","nh-kicker",s.label),el("h2","",s.title));
  const body=el("div","nh-growth-summary"),status=el("p","nh-copy","Finding "+titleForChild(this.child)+"’s milestones…");
  body.append(status);this.card.append(body,button("nh-pill nh-primary nh-growth-open","Explore the growing story",()=>this.openGrowth()));
  const id=String(this.child.id);
  const current=()=>body.isConnected&&this.card.contains(body)&&this.mode==="daily"&&String(this.child?.id)===id;
  this.requestGrowth().then(m=>{
   if(!current())return;
   const metrics=el("div","ng-metrics");
   for(const [n,label] of [[m.attended,"Sessions attended"],[m.hours,"Learning hours"],[m.achievements.length,"Milestones"]]){
    const stat=el("div","ng-stat");stat.append(el("strong","",n===null?"—":new Intl.NumberFormat("en-PH",{maximumFractionDigits:1}).format(n)),el("span","",label));metrics.append(stat)
   }
   body.replaceChildren(metrics);
   const latest=m.achievements[0];
   if(latest){const section=el("section","ng-celebration nh-latest-milestone");section.append(el("h3","","Latest milestone"),el("p","ng-milestone",text(latest.badge.parent_title)||"A little milestone"));if(text(latest.badge.parent_message))section.append(el("p","ng-explain",text(latest.badge.parent_message)));body.append(section)}
   else body.append(el("p","nh-copy","New milestones will appear here as they are earned."));
  }).catch(()=>{if(current())status.textContent="Your child’s growing story is ready to explore when the connection is available."})
 }
 renderFamily(s){
  this.card.append(el("small","nh-kicker",s.label),el("h2","",s.title));
  const body=el("div","nh-family-body");this.card.append(body);
  if(this.child&&this.days.length){const days=el("section","nh-family-section");days.append(el("h3","","Recent days"));this.days.forEach((day,k)=>days.append(button("nh-family-item",dateString(day.attendance_date),()=>this.selectDay(k))));body.append(days)}
  if(this.child)body.append(button("nh-family-item","Look how "+titleForChild(this.child)+" has grown",()=>this.openGrowth()));
  if(this.children.length>1){const kids=el("section","nh-family-section");kids.append(el("h3","","Choose a child"));this.children.forEach(c=>{const b=button("nh-family-item",titleForChild(c),()=>this.loadChild(c));if(c.id===this.child?.id)b.setAttribute("aria-current","true");kids.append(b)});body.append(kids)}
  if(!this.children.length)body.append(el("p","nh-copy","No children are linked to this account yet. Please contact your playschool."));
  if(this.child&&this.days.length){
   const memories=el("section","nh-family-section nh-memory-links");memories.append(el("h3","","Our memories"),
    this.familyLink("All photos & videos","photos",()=>this.history?.open("photos")),
    this.familyLink("Past journeys","journeys",()=>this.history?.open("journeys")));
   body.append(memories)
  }
 }
 familyLink(label,kind,action){
  const b=button("nh-family-item nh-memory-link","",action),mark=el("span","nh-memory-icon"),chevron=el("span","nh-memory-chevron","›");
  mark.innerHTML=kind==="photos"?'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 18 6-6 4 4 3-3 4 4"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1v14"/></svg>';
  b.append(mark,el("span","",label),chevron);return b
 }
 async refreshNotifications(){
  const account=this.account,badge=this.notificationBadge;if(!this.active||!badge)return;
  try{const result=await this.request("/nesthome_notifications");if(!this.active||this.account!==account||this.notificationBadge!==badge)return;const count=Number(result.unread_count)||0;badge.textContent=count>99?"99+":String(count);badge.hidden=!count;this.notificationButton.setAttribute("aria-label",count?"Notifications, "+count+" unread":"Notifications");return result}catch(_){return null}
 }
 async openNotifications(){
  if(!this.active||this.loadingDay||this.dialog.open)return;
  const d=this.dialog;d.className="nh-album nh-account-screen";d.setAttribute("aria-label","Notifications");d.replaceChildren();
  const background=el("img","nh-account-paint");background.src=this.theme?.src||settings[0].src;background.alt="";
  const header=el("header","na-head nh-account-head"),brand=el("div","nh-account-brand"),mark=el("img","nh-brand-mark"),heading=el("div");mark.src="assets/nh_logo.webp";mark.alt="";heading.append(el("h2","","Notifications"),el("span","nh-brand-caption","The Little Nest Playschool"));brand.append(mark,heading);header.append(brand,button("nh-header-account","Close",()=>d.close()));
  const body=el("div","nh-account-scroll"),panel=el("section","nh-account-panel nh-notification-panel");body.append(panel);d.append(background,header,body);d.showModal();this.updateMotion();window.NestHomeUsage?.event("notifications_open");
  const live=()=>d.open&&panel.isConnected;
  const render=async()=>{panel.replaceChildren(el("p","","Loading notifications…"));const result=await this.refreshNotifications();if(!live())return;panel.replaceChildren();
   if(!result){panel.append(el("p","","Unable to load notifications."),button("nh-header-account","Try again",render));return}
   const list=arr(result.notifications);if(!list.length){panel.append(el("h3","","You're all caught up"),el("p","","New updates will appear here."));return}
   const act=async(path,id)=>{try{await this.request(path,{method:"POST",body:id===undefined?{}:{recipient_id:id}});if(live())await render();else this.refreshNotifications()}catch(_){if(live())panel.prepend(el("p","","Unable to update notification. Please try again."))}};
   if(result.unread_count)panel.append(button("nh-notification-action","Mark all as read",()=>act("/nesthome_notification_mark_all_read")));
   for(const n of list){const row=el("article","nh-notification-row"+(!n.read_at?" nh-notification-unread":"")),main=button("nh-notification-content","",()=>act("/nesthome_notification_open",n.recipient_id));main.append(el("strong","",n.title),el("span","",n.message));const date=new Date(Number(n.published_at));if(n.published_at&&!isNaN(+date))main.append(el("small","",date.toLocaleString("en-PH",{timeZone:"Asia/Manila",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})));const dismiss=button("nh-notification-dismiss","×",()=>act("/nesthome_notification_dismiss",n.recipient_id));dismiss.setAttribute("aria-label","Dismiss notification");row.append(main,dismiss);panel.append(row)}
  };await render()
 }
 openAccountMenu(){
  if(!this.active||this.loadingDay||this.dialog.open)return;
  window.NestHomeUsage?.event("account_open");
  const d=this.dialog;d.className="nh-album nh-account-screen";d.setAttribute("aria-label","Your account");d.replaceChildren();
  const background=el("img","nh-account-paint");background.src=this.theme?.src||settings[0].src;background.alt="";background.draggable=false;background.setAttribute("aria-hidden","true");background.style.transform=this.paint?.style.transform||"translate3d(0,0,0)";
  const header=el("header","na-head nh-account-head"),brand=el("div","nh-account-brand"),mark=el("img","nh-brand-mark"),heading=el("div");
  mark.src="assets/nh_logo.webp";mark.alt="";heading.append(el("h2","","Your account"),el("span","nh-brand-caption","The Little Nest Playschool"));brand.append(mark,heading);header.append(brand,button("nh-header-account nh-account-signout","Sign out",()=>this.onSignOut()));
  const body=el("div","nh-account-scroll"),profile=el("section","nh-account-panel"),user=this.account||{},parent=this.parentProfile||user.parent||{};
  const fullName=p=>text(p.full_name)||text(p.name)||[text(p.first_name),text(p.last_name)].filter(Boolean).join(" ");
  const name=fullName(parent)||fullName(user);
  const detail=(container,label,value)=>{if(!text(value))return;const row=el("div","nh-account-detail");row.append(el("span","",label),el("strong","",value));container.append(row)};
  profile.append(el("h3","","Parent profile"));if(name)profile.append(el("p","nh-account-person",name));
  detail(profile,"User ID",text(user.user_id));
  detail(profile,"Email",text(user.email)||text(parent.email)||"Not provided");
  detail(profile,"Mobile number",text(user.cell)||text(user.cellphone)||text(user.mobile_number)||text(user.phone)||text(parent.phone)||text(parent.cellphone)||text(parent.mobile_number)||"Not provided");
  profile.append(button("nh-account-detail nh-account-edit-link","Edit account details",()=>{
   const form=el("form","nh-account-edit"),email=el("input"),mobile=el("input"),message=el("p","nh-account-secondary"),save=el("button","nh-account-password","Save changes");
   const field=(label,input)=>{const wrap=el("label","nh-account-edit-field");wrap.append(el("span","",label),input);return wrap};
   email.type="email";email.required=true;email.autocomplete="email";email.value=text(user.email)||text(parent.email);
   mobile.type="tel";mobile.required=true;mobile.autocomplete="tel";mobile.value=text(user.cell)||text(user.cellphone)||text(user.mobile_number)||text(user.phone)||text(parent.phone)||text(parent.cellphone)||text(parent.mobile_number);
   save.type="submit";message.setAttribute("role","status");
   form.append(field("Email",email),field("Mobile number",mobile),save,button("nh-account-password","Change password",()=>this.onPassword()),button("nh-account-password","Cancel",()=>{d.close();this.openAccountMenu()}),message);
   profile.replaceChildren(el("h3","","Edit account details"),form);email.focus();
   form.addEventListener("submit",async e=>{e.preventDefault();if(save.disabled)return;save.disabled=true;message.textContent="Saving…";try{
    const result=await this.request("/update_contact_details",{method:"POST",body:{email:email.value.trim(),mobile:mobile.value.trim()}});
    if(!result.success)throw Error("Save failed");
    Object.assign(user,{email:result.email,cell:result.mobile});Object.assign(parent,{email:result.email,phone:result.mobile});
    if(this.active&&d.open&&form.isConnected){d.close();this.openAccountMenu()}
   }catch(error){message.textContent="Unable to save your details. Please try again."}finally{save.disabled=false}});
  }));body.append(profile);
  const family=el("section","nh-account-panel");family.append(el("h3","","Your children"));
  const children=this.children.length?this.children:(this.child?[this.child]:[]);
  children.forEach(c=>{
   const current=String(c.id)===String(this.child?.id),child=current?{...c,...this.child}:c,kid=el("div","nh-account-child");
   const full=text(child.name)||titleForChild(child);
   detail(kid,"Full name",full);
   const start=text(child.start_date);if(start&&/^\d{4}-\d{2}-\d{2}/.test(start)){const date=new Date(start.slice(0,10)+"T12:00:00");if(!isNaN(+date))detail(kid,"Joined the Nest",date.toLocaleDateString("en-PH",{month:"long",day:"numeric",year:"numeric"}))}
   detail(kid,"Playschool",text(child.franchise?.branch_name)||text(child.franchise_name)||text(child.branch_name)||"Not available");
   if(!current)kid.append(button("nh-family-item","Open "+titleForChild(child)+"’s journey",()=>{d.close();this.loadChild(c)}));
   family.append(kid)
  });
  if(!children.length)family.append(el("p","nh-account-secondary","No children are linked to this account yet."));
  body.append(family);
  const planned=(title,items)=>{
   const section=el("section","nh-account-panel"),head=el("div","nh-account-section-head");
   head.append(el("h3","",title),el("span","nh-account-pending","Coming soon"));section.append(head);
   items.forEach(label=>section.append(el("div","nh-account-planned-row",label)));body.append(section)
  };
  const enrollment=el("section","nh-account-panel");enrollment.append(el("h3","","Enrollment details"));
  const enrolled=this.child||{},schedule=enrolled.session||this.children.find(c=>String(c.id)===String(enrolled.id))?.session;
  const enrolledDate=text(enrolled.enrolled_date);if(/^\d{4}-\d{2}-\d{2}/.test(enrolledDate)){const date=new Date(enrolledDate.slice(0,10)+"T12:00:00");if(!isNaN(+date))detail(enrollment,"Enrollment date",date.toLocaleDateString("en-PH",{month:"long",day:"numeric",year:"numeric"}))}
  const days=Array.isArray(schedule?.scheduled_days)?schedule.scheduled_days.filter(Boolean).join(", "):"";
  const clock=value=>{const raw=text(value),m=raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);if(!m)return raw;const hour=Number(m[1]);return (hour%12||12)+":"+m[2]+" "+(hour<12?"AM":"PM")};
  const startTime=clock(schedule?.start_time_slot),endTime=clock(schedule?.end_time_slot);
  detail(enrollment,"Class days",days||"Not available");
  detail(enrollment,"Class time",startTime&&endTime?startTime+" – "+endTime:"Not available");body.append(enrollment);
  const privacy=el("section","nh-account-panel"),privacyHead=el("div","nh-account-section-head");
  privacyHead.append(el("h3","","Privacy & sharing"));privacy.append(privacyHead);
  const policyLink=el("a","nh-account-planned-row","Privacy Policy");policyLink.href="privacy.html";policyLink.target="_blank";policyLink.rel="noopener noreferrer";policyLink.style.display="block";policyLink.style.color="inherit";privacy.append(policyLink);
  body.append(privacy);
  const pushPanel=el("section","nh-account-panel"),pushStatus=el("p","nh-account-secondary","Receive updates on this device."),pushButton=button("nh-account-detail nh-account-edit-link","Enable notifications",async()=>{
   pushButton.disabled=true;
   try{
    if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window))throw new Error("On iPhone, add NestHome to your Home Screen and open it there first.");
    if(pushButton.dataset.enabled==="true"){await window.NestHomePush.disable(this.request);pushButton.dataset.enabled="false";pushButton.textContent="Enable notifications";pushStatus.textContent="Notifications disabled on this device."}
    else{await window.NestHomePush.enable(this.request);pushButton.dataset.enabled="true";pushButton.textContent="Disable notifications";pushStatus.textContent="Notifications enabled on this device."}
   }catch(error){pushStatus.textContent=error.message||"Unable to update notifications."}finally{pushButton.disabled=false}
  });pushPanel.append(el("h3","","Notifications"),pushStatus,pushButton);body.append(pushPanel);
  window.NestHomePush?.current().then(sub=>{if(sub&&pushButton.isConnected&&!pushButton.disabled){pushButton.dataset.enabled="true";pushButton.textContent="Disable notifications";pushStatus.textContent="Notifications enabled on this device."}}).catch(()=>{});
  const contact=el("section","nh-account-panel");contact.append(el("h3","","My Playschool"));
  const school=this.child||{},branch=school.franchise||{};
  const linkDetail=(label,value,href)=>{if(!text(value)||!href)return;const row=el("div","nh-account-detail"),strong=el("strong",""),a=el("a","",value);a.href=href;a.style.color="inherit";a.style.overflowWrap="anywhere";if(href.startsWith("https:")){a.target="_blank";a.rel="noopener noreferrer"}strong.append(a);row.append(el("span","",label),strong);contact.append(row)};
  const webLink=value=>{try{const u=new URL(text(value));return u.protocol==="https:"?u.href:""}catch(_){return ""}};
  detail(contact,"Your playschool",text(branch.branch_name)||text(school.franchise_name)||text(school.branch_name)||"Not available");
  detail(contact,"Address",text(branch.address));detail(contact,"Landmark",text(branch.landmarks));
  const email=text(branch.franchise_email);if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))linkDetail("Email",email,"mailto:"+email);
  linkDetail("Facebook","Visit Facebook page",webLink(branch.social_fb));
  linkDetail("Directions","Get directions",webLink(branch.google_maps_link));body.append(contact);
  
  const nav=el("nav","nh-chapter-nav na-context-nav nh-account-nav"),line=el("div","nh-nav-line");
  nav.setAttribute("aria-label","Account navigation");
  const back=button("nh-nav-origin",this.mode==="growth"?"← Back to growth":"← Back to journey",()=>d.close());
  line.append(back,el("span","nh-nav-name","Account"));nav.append(line);
  if(this.stops?.length){const dots=this.makeChapterDots(this.stops,this.step,i=>{d.close();this.step=i;this.render(true)});nav.append(dots);d.append(background,header,body,nav);d.showModal();this.centerChapterDot(dots,this.step)}
  else{d.append(background,header,body,nav);d.showModal()}
  this.updateMotion()
 }
 updateHeader(s){
  const family=s.type==="family",growth=this.mode==="growth";
  if(this.menuButton){this.menuButton.hidden=family||growth;this.menuButton.disabled=false;this.menuButton.setAttribute("aria-label","Open family and recent days")}
  if(this.familyHeader)this.familyHeader.hidden=!family;
  if(this.growthHeader)this.growthHeader.hidden=!growth;
  if(this.headerLabel)this.headerLabel.textContent="Family & days";
  if(this.menuCalendar)this.menuCalendar.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons.menu+'</svg>';
  if(family){this.sessionDate.textContent="Your family";this.sessionDate.removeAttribute("datetime");this.sessionDate.hidden=false}
  else if(growth){this.sessionDate.textContent="My growth";this.sessionDate.removeAttribute("datetime");this.sessionDate.hidden=false}
  else if(this.day){this.sessionDate.textContent=shortDate(this.day.attendance_date);this.sessionDate.dateTime=String(this.day.attendance_date).slice(0,10);this.sessionDate.hidden=false}
  else{this.sessionDate.textContent="My journey";this.sessionDate.removeAttribute("datetime");this.sessionDate.hidden=false}
 }
 chapterTitle(stop){return stop?.title||stop?.label||"Memories"}
 makeChapterDots(stops,active,onChoose){
  const dots=el("div","nh-chapter-dots");dots.setAttribute("role","group");dots.setAttribute("aria-label","Choose a chapter");
  stops.forEach((stop,i)=>{
   const name=this.chapterTitle(stop),b=button("nh-chapter-dot","",()=>onChoose(i));
   b.append(el("span","nh-dot-mark"));b.setAttribute("aria-label",name+" ("+(i+1)+" of "+stops.length+")");b.title=name;
   if(i===active)b.setAttribute("aria-current","step");dots.append(b)
  });
  return dots
 }
 centerChapterDot(dots,step){const current=dots.children[step];if(current)dots.scrollLeft=Math.max(0,current.offsetLeft-dots.clientWidth/2+current.offsetWidth/2)}
 originButton(){
  const b=button("nh-nav-origin","← Back to journey",()=>this.returnToDays());b.title="Back to journey";b.setAttribute("aria-label","Back to journey");return b
 }
 renderChapterNav(){
  const s=this.stops[this.step];if(!s)return;
  window.NestHomeUsage?.view(s.type,this.day?.attendance_id,this.step,this.mode);
  this.nav.hidden=false;this.nav.replaceChildren();
  const line=el("div","nh-nav-line"),label=el("span","nh-nav-name",this.chapterTitle(s));
  label.setAttribute("aria-live","polite");label.title=label.textContent;
  if(this.mode==="growth")line.append(this.originButton());
  else if(this.archiveReturn)line.append(button("nh-nav-origin","← Past journeys",()=>this.returnArchivedJourney()));
  line.append(label);
  if(this.mode!=="growth"&&this.step===this.stops.length-1&&this.dayIndex+1<this.days.length)line.append(button("nh-nav-action","Earlier day",()=>this.openDay(this.dayIndex+1)));
  else if(this.mode!=="growth"&&this.step===0&&this.dayIndex>0)line.append(button("nh-nav-action","More recent day",()=>this.openDay(this.dayIndex-1,true)));
  this.nav.append(line);
  const dots=this.makeChapterDots(this.stops,this.step,i=>{if(this.loadingDay||this.dialog.open)return;this.step=i;this.render(true);this.nav.querySelectorAll(".nh-chapter-dot")[i]?.focus({preventScroll:true})});
  this.nav.append(dots);this.centerChapterDot(dots,this.step)
 }
 async openGrowth(retry=false){
  if(!this.child||this.loadingDay||(this.mode==="growth"&&!retry))return;
  if(!retry)this.daily=this.dailySnapshot();
  const rev=++this.rev,id=this.child.id,theme=growthTheme;this.setMode("growth");this.loadingDay=true;this.stops=[];this.growthModel=null;
  this.sessionDate.textContent="My growth";this.sessionDate.removeAttribute("datetime");this.sessionDate.hidden=false;this.status("Look how I’ve grown","Finding "+titleForChild(this.child)+"’s milestones…");
  const art=this.preloadPainting(theme);
  try{
   const model=await this.requestGrowth();if(rev!==this.rev||!this.active||String(this.child?.id)!==String(id))return;
   this.growthModel=model;
   await Promise.race([art,new Promise(resolve=>setTimeout(resolve,1800))]);if(rev!==this.rev||!this.active)return;
   this.theme=theme;this.paint.src=theme.src;this.stops=window.NestHomeGrowth.stops(this.growthModel);this.step=0;this.loadingDay=false;this.render(false);
  }catch(e){
   if(rev!==this.rev||!this.active)return;this.loadingDay=false;if(e.status===401){this.onSignOut();return}
   this.status("My growing story","We couldn’t open the developmental journey right now.",()=>this.openGrowth(true))
  }
 }
 returnToDays(){
  if(this.mode!=="growth")return;
  ++this.rev;this.loadingDay=false;const saved=this.daily;this.setMode("daily");this.daily=null;this.growthModel=null;
  if(saved?.stops?.length&&saved.theme){
   Object.assign(this,saved);this.paint.src=this.theme.src;this.render(false)
  }else{this.stops=[];this.sessionDate.hidden=true;if(this.days.length)this.openDay(0);else this.openEmptyJourney()}
 }
 selectDay(k){
  if(this.mode==="growth"){++this.rev;this.loadingDay=false;this.setMode("daily");this.daily=null;this.growthModel=null;this.stops=[]}
  return this.openDay(k)
 }
 advance(dir){if(this.loadingDay||!this.stops?.length||this.dialog.open)return;
 const next=this.step+dir;
 if(this.mode==="growth"){if(next<0||next>=this.stops.length){this.place(true);return}this.step=next;this.render(true);return}
 if(next>=this.stops.length){if(this.dayIndex+1<this.days.length)this.openDay(this.dayIndex+1);else this.place(true);return}
 if(next<0){if(this.dayIndex>0)this.openDay(this.dayIndex-1,true);return}this.step=next;this.render(true)}
 render(smooth=true){
  this.feedback?.attachCurrent();
  const s=this.stops[this.step];if(!s)return;
  if(this.mode==="daily"&&s.type!=="family")this.familyReturn=null;
  this.message.hidden=true;this.card.hidden=false;this.card.className="nh-"+s.type;this.card.replaceChildren();this.updateHeader(s);this.place(smooth);this.renderChapterNav();
  if(s.type==="exitSurvey"&&this.exitSurvey){this.exitSurvey.render(this.card);}else if(s.type==="feedback"&&this.feedback){this.feedback.render(this.card,s);}else if(s.type==="development"){window.NestHomeGrowth.render(this.card,s,this.growthModel,()=>this.returnToDays());}else if(s.type==="growthPreview"){this.renderGrowthPreview(s)}else if(s.type==="family"){this.renderFamily(s)}else{
    this.card.append(el("small","nh-kicker",s.label));
    if(s.title)this.card.append(el(s.type==="intro"?"h1":"h2","",s.title));
    if(s.heading)this.card.append(el("strong","",s.heading));
    const p=el("p","nh-copy",s.copy);this.card.append(p);if(s.credit)this.card.append(el("div","nh-credit",s.credit));
    this.renderCollage(s);
    this.fitCard()
  }
  this.finishOpening()
 }
 fitCard(){
  const card=this.card;if(card?.hidden||["nh-growthPreview","nh-family","nh-development","nh-exitSurvey"].includes(card?.className))return;const p=card?.querySelector(".nh-copy");if(!p)return;
  const collage=card.querySelector(".nh-collage"),hasPrints=collage?.querySelector(".nh-prints");
  card.classList.remove("nh-fade-bottom");
  p.style.fontSize="";p.style.lineHeight="";p.style.overflowY="hidden";
  if(collage){collage.classList.toggle("nh-collage-compact",!hasPrints);collage.style.height=""}
  let font=parseFloat(getComputedStyle(p).fontSize);const ratio=parseFloat(getComputedStyle(p).lineHeight)/font||1.4;
  const overflows=()=>p.scrollHeight>p.clientHeight+1||card.scrollHeight>card.clientHeight+1;
  if(collage&&hasPrints&&overflows()){
    const height=collage.clientHeight,extra=Math.max(p.scrollHeight-p.clientHeight,card.scrollHeight-card.clientHeight,0);
    if(height-extra<126)collage.classList.add("nh-collage-compact");
    else collage.style.height=(height-extra-4)+"px";
  }
  while(overflows()&&font>14){font=Math.max(14,font-.5);p.style.fontSize=font+"px";p.style.lineHeight=(font*ratio)+"px"}
  if(overflows())p.style.overflowY="auto";
  // Reveal the painting only below short text-only stories, never behind the text.
  if(!collage&&!this.mediaFailed&&!overflows()&&[...card.children].every(n=>n.getBoundingClientRect().bottom<=card.getBoundingClientRect().top+card.clientHeight*.64))card.classList.add("nh-fade-bottom")
 }
 picture(item){
  const b=button("nh-print","",()=>this.openGallery(item));b.setAttribute("aria-label",item.media_kind==="video"?"Open video in album":"Open photograph in album");
  const url=safeHTTPS(item.thumbnail_url);if(url){const image=el("img");image.src=url;image.alt="";image.draggable=false;image.loading="lazy";image.referrerPolicy="no-referrer";image.onerror=()=>{image.hidden=true;b.classList.add("nh-print-missing");b.append(el("span","nh-print-placeholder","Open memory"))};b.append(image)}else b.append(el("span","nh-print-placeholder","Open memory"));if(item.media_kind==="video")b.append(el("span","nh-video","▶"));return b
 }
 renderCollage(s){
  if(this.mediaFailed){this.card.append(button("nh-pill nh-collage-retry","Photos unavailable · Try again",()=>this.retryMedia()));return}
  const pool=arr(this.mediaData?.media),total=Number(this.mediaData?.total_media)||pool.length;if(!total)return;
  const collage=el("section","nh-collage"),head=el("div","nh-collage-head"),label=el("span","nh-collage-label","Moments from this day");
  head.append(label,button("nh-collage-all","View all "+total+" →",()=>this.openGallery()));collage.append(head);
  const prints=el("div","nh-prints");
  if(pool.length){
   const count=Math.min(pool.length,this.step===0?1:this.step%3===2?2:3),start=this.step%pool.length;
   for(let k=0;k<count;k++)prints.append(this.picture(pool[(start+k)%pool.length]))
  }
  if(prints.children.length)collage.append(prints);else collage.classList.add("nh-collage-compact");
  this.card.append(collage)
 }
 async retryMedia(){
  if(!this.active||!this.day||this.loadingDay)return;
  const rev=this.rev;
  try{const data=await this.firstGallery(this.day);if(rev!==this.rev||!this.active)return;this.mediaData=data;this.mediaFailed=false;this.render(false)}catch(e){if(rev===this.rev&&e.status===401)this.onSignOut()}
 }
 openGallery(item){if(this.album)this.album.open(item)}
 dailySnapshot(){return {day:this.day,dayIndex:this.dayIndex,step:this.step,stops:this.stops,theme:this.theme,mediaData:this.mediaData,mediaFailed:this.mediaFailed}}
 async openArchivedJourney(day,snapshot){
  if(!this.child||!day?.attendance_id||this.loadingDay||this.archiveReturn)return;
  this.archiveReturn={daily:this.dailySnapshot(),days:this.days.slice(),familyReturn:this.familyReturn,history:snapshot};
  this.history?.close();if(this.dialog.open)this.dialog.close();this.days=[day];this.stops=[];this.dayIndex=0;
  await this.openDay(0)
 }
 returnArchivedJourney(reopen=true){
  const saved=this.archiveReturn;if(!saved||this.loadingDay)return;
  this.archiveReturn=null;++this.rev;this.days=saved.days;this.familyReturn=saved.familyReturn;Object.assign(this,saved.daily);
  this.paint.src=this.theme.src;this.render(false);
  if(reopen)this.history?.open("journeys",saved.history)
 }
 returnFromFamily(){
   if(this.mode!=="daily"||this.stops[this.step]?.type!=="family"||this.loadingDay)return;
   const saved=this.familyReturn;this.familyReturn=null;
   if(saved?.stops?.length&&saved.theme){Object.assign(this,saved);this.paint.src=this.theme.src;this.render(false);return}
   // If the parent reached Family by swiping, go back to the preceding story.
   if(this.step>0){this.step--;this.render(true);return}
   if(this.days.length)return this.openDay(0);
 }
 menu(){
   if(!this.active||this.loadingDay)return;
   if(this.mode==="growth")return this.returnToDays();
   if(this.archiveReturn)return this.returnArchivedJourney(false);
   if(this.stops[this.step]?.type==="family")return this.returnFromFamily();
   this.familyReturn=this.stops?.length&&!this.card.hidden?this.dailySnapshot():null;
   if(!this.days.length){this.openEmptyJourney(true);return}
   const index=this.days.length-1;
   if(this.dayIndex===index&&this.stops.some(s=>s.type==="family")){this.step=this.stops.findIndex(s=>s.type==="family");this.render(true)}
   else return this.openDay(index,true,true)
 }
 updateMotion(){
  cancelAnimationFrame(this.frame);this.frame=0;const canvas=this.air;if(!canvas)return;const ctx=canvas.getContext("2d");const w=this.phone.clientWidth,h=this.phone.clientHeight,scale=Math.min(devicePixelRatio||1,1.5);canvas.width=w*scale;canvas.height=h*scale;ctx.scale(scale,scale);
  if(!this.active||!this.motionEnabled||this.dialog?.open||document.hidden)return;
  let last=0;const start=performance.now();
  const tick=now=>{if(!this.active||!this.motionEnabled||this.dialog?.open||document.hidden){ctx.clearRect(0,0,w,h);return}if(now-last>=31){last=now;ctx.clearRect(0,0,w,h);animate(ctx,w,h,(now-start)/1000,this.theme?.motion||settings[0].motion,this.step)}this.frame=requestAnimationFrame(tick)};this.frame=requestAnimationFrame(tick)
 }
}
function animate(ctx,w,h,t,motion,step){
 const s=Math.max(.8,Math.min(1.4,Math.min(w,h)/390)),sin=Math.sin,cos=Math.cos,pi=Math.PI;ctx.save();
 if(motion.includes("birds")){let p=(t+1.5)%30/11;if(p<1){for(let k=0;k<3;k++){const x=w*(1.13-1.5*p)+k*27*s,y=h*(.12+.014*sin(t*1.4+k))+k*5;ctx.save();ctx.translate(x,y);ctx.scale(s*(1-k*.17),s*(1-k*.17));ctx.strokeStyle="#3d48439e";ctx.lineWidth=1.3;ctx.lineCap="round";const f=3.6*sin(t*10+k);ctx.beginPath();ctx.moveTo(-9,-3-f);ctx.quadraticCurveTo(-4,-4-f,0,0);ctx.quadraticCurveTo(4,-4-f,9,-3-f);ctx.stroke();ctx.restore()}}}
 if(motion.includes("butterflies")||motion.includes("dragonflies")){const p=((t+1.9)%26)/15;if(p<1){let x=w*(-.09+1.18*p+.03*sin(12*pi*p)),y=h*(.72+.05*sin(8*p)+.018*sin(38*p));ctx.translate(x,y);ctx.rotate(.35*cos(p*25));ctx.scale(s,s);const wing=.14+.85*Math.abs(sin(t*(motion.includes("dragonflies")?27:15)));const dragon=motion.includes("dragonflies");for(let side of [-1,1]){ctx.save();ctx.scale(side*wing,1);ctx.fillStyle=dragon?"#a8d6cfb0":"#e9a042";ctx.strokeStyle="#785937";ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-3,-15,-24,-16,-14,-2);ctx.quadraticCurveTo(-9,7,0,0);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-18,0,-14,12,-5,7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}ctx.fillStyle="#62492d";ctx.fillRect(-1,-5,2,10);ctx.restore();ctx.save()}}
 if(motion.includes("leaves")||motion.includes("seeds"))for(let k=0;k<4;k++){const a=(t+k*5+3)%27/15;if(a>1)continue;ctx.save();ctx.translate(w*((.12+k*.24+.16*a)%1)+13*sin(a*10+k),h*(.10+.86*a));ctx.rotate(a*5+k);ctx.globalAlpha=.7;if(motion.includes("leaves")){ctx.fillStyle=k%2?"#d9bf6b":"#7c9b56";ctx.beginPath();ctx.ellipse(0,0,2*s,6*s,.4,0,pi*2);ctx.fill();ctx.strokeStyle="#7b7944";ctx.stroke()}else{ctx.strokeStyle="#fffbe2";ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,7*s);for(let l=-3;l<=3;l++){ctx.moveTo(0,0);ctx.lineTo(l*1.7*s,-4*s)}ctx.stroke()}ctx.restore()}
 if(motion.includes("fireflies"))for(let k=0;k<7;k++){const x=w*((k*.341+.12+.015*sin(t*.8+k))%1),y=h*(.55+.05*k+.018*sin(t+k));const a=Math.max(0,sin(t*1.2+k*2));if(a<.1)continue;ctx.shadowBlur=9;ctx.shadowColor="#fff6b5";ctx.fillStyle="rgba(255,246,167,"+a*.85+")";ctx.beginPath();ctx.arc(x,y,1.7*s,0,pi*2);ctx.fill();ctx.shadowBlur=0}
 ctx.restore()
}
window.NestHomeJourney=NestHomeJourney;
})();

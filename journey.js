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
const themeForDay=(day)=>{const group=Number(day.session_attendance_id)||Number(day.attendance_id)||0;return settings[((group%settings.length)+settings.length)%settings.length]};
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
 if(media.total_media>0)stops.push({type:"gallery"});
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
class NestHomeJourney {
 constructor(root,request,onSignOut,onPassword){this.root=root;this.request=request;this.onSignOut=onSignOut;this.onPassword=onPassword;this.rev=0;this.mode="daily";this.daily=null;this.familyReturn=null;this.growthModel=null;this.growthCache=null;this.step=0;this.dayIndex=0;this.loadingDay=false;this.media=new Map();this.paintings=new Map();this.children=[];this.days=[];this.active=false;this.reduce=matchMedia("(prefers-reduced-motion: reduce)");this.motionEnabled=!this.reduce.matches;this.resize=()=>{if(this.active){this.place(false);this.fitCard()}};this.key=e=>{if(!this.active||this.dialog?.open)return;if(e.key==="ArrowRight")this.advance(1);else if(e.key==="ArrowLeft")this.advance(-1)};window.addEventListener("resize",this.resize);window.addEventListener("keydown",this.key)}
 async get(path,params={}){const q=new URLSearchParams(params).toString();return this.request(path+(q?"?"+q:""))}
 open(){this.close();this.active=true;document.body.classList.add("nh-open");this.root.hidden=false;document.querySelector(".layout").hidden=true;this.make();this.loadFamily()}
 close(){this.active=false;this.rev++;this.loadingDay=false;this.media.clear();this.paintings.clear();this.children=[];this.days=[];this.child=null;this.mode="daily";this.daily=null;this.familyReturn=null;this.growthModel=null;this.growthCache=null;this.stops=[];if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;if(this.dialog?.open)this.dialog.close();this.root.replaceChildren();this.root.hidden=true;document.body.classList.remove("nh-open");document.querySelector(".layout").hidden=false}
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
  const calendar=el("span","nh-calendar-mark");calendar.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons.menu+'</svg>';menu.append(meta,calendar);this.menuCalendar=calendar;this.menuButton=menu;header.append(menu);
  this.growthBack=button("nh-header-back","",()=>this.returnToDays());this.growthBack.hidden=true;this.growthBack.setAttribute("aria-label","Back to the daily journey");
  const backArrow=el("span","nh-back-arrow","");backArrow.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"/></svg>';
  this.growthBack.append(backArrow,el("span","","Back to journey"));header.append(this.growthBack);
  this.nav=el("nav","nh-chapter-nav");this.nav.setAttribute("aria-label","Journey chapters");this.nav.hidden=true;
  this.message=el("div","nh-message");this.message.hidden=true;this.dialog=el("dialog");this.dialog.id="nh-modal";
  this.phone.append(this.paint,this.air,header,this.card,this.message,this.nav);this.root.append(this.phone,this.dialog);
  let start=null,suppressClick=false;
  this.phone.addEventListener("pointerdown",e=>{
   suppressClick=false;if(e.target.closest(".nh-chapter-nav"))return;const tapped=e.target.closest("button");
   if((tapped&&!tapped.matches(".nh-print,.nh-cover"))||this.loadingDay||!this.stops?.length||!e.isPrimary)return;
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
  this.dialog.addEventListener("close",()=>{if(!this.dialog.open){this.dialog.replaceChildren();this.updateMotion()}});
  this.updateMotion()
 }
 status(title,copy,retry){this.card.hidden=true;this.nav.hidden=true;this.message.hidden=false;this.message.replaceChildren(el("h2","",title),el("p","",copy));if(retry)this.message.append(button("nh-pill","Try again",retry));if(this.mode==="growth")this.message.append(button("nh-pill nh-status-back","Back to journey",()=>this.returnToDays()))}
 fail(error,retry){if(error?.status===401){this.onSignOut();return}this.status("Let’s try again","We couldn't open these memories right now.",retry)}
 async loadFamily(){
   const rev=++this.rev;this.status("Opening NestHome","Finding your family's memories…");
   try{const r=await this.get("/my_children");if(rev!==this.rev||!this.active)return;this.children=arr(r.children);if(!this.children.length){this.openEmptyJourney();return}
   await this.loadChild(this.children[0])}catch(e){if(rev===this.rev&&this.active)this.fail(e,()=>this.loadFamily())}
 }
 async loadChild(child){
   const rev=++this.rev;this.child=child;this.mode="daily";this.daily=null;this.familyReturn=null;this.growthModel=null;this.growthCache=null;this.setMode("daily");this.days=[];this.day=null;this.dayIndex=0;this.stops=[];this.loadingDay=false;this.media.clear();this.sessionDate.hidden=true;this.status("Opening "+titleForChild(child)+"’s journey","Finding their latest days at the Nest…");
   try{const r=await this.get("/child_journey",{student_id:child.id});if(rev!==this.rev||!this.active)return;this.child={...child,...r.child};this.days=arr(r.journey).sort((a,b)=>String(b.attendance_date).localeCompare(String(a.attendance_date))).slice(0,2);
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
 prefetchDay(index){
  const day=this.days[index];if(!day||!this.active)return;
  this.preloadPainting(themeForDay(day));this.firstGallery(day).catch(()=>{})
 }
 async openDay(index,atEnd=false,fromFamilyMenu=false){
  if(!this.days[index]||this.loadingDay||this.mode!=="daily")return;
  if(!fromFamilyMenu)this.familyReturn=null;
  const rev=++this.rev,day=this.days[index],theme=themeForDay(day),wasShowing=!!(this.stops?.length&&!this.card.hidden),changed=wasShowing&&this.dayIndex!==index;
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
  if(this.mediaFailed)this.stops.splice(Math.min(2,this.stops.length),0,{type:"galleryError",label:"Photos and videos",title:"Memories",copy:"We couldn’t load these photos and videos. You can try again."});
  if(index===0)this.stops.push(this.growthStop());
  if(index===this.days.length-1)this.stops.push(this.familyStop());
  this.step=atEnd?this.stops.length-1:0;this.loadingDay=false;this.render(false);
  if(changed&&!this.reduce.matches){
   if(outgoing){outgoing.animate([{opacity:1},{opacity:0}],{duration:480,easing:"ease-in-out",fill:"forwards"}).finished.then(()=>outgoing.remove(),()=>outgoing.remove())}
   this.card.animate([{opacity:0},{opacity:1}],{duration:330,delay:120,fill:"backwards"});
   this.sessionDate.animate([{opacity:.25},{opacity:1}],{duration:480,easing:"ease-out"});
  }
  const other=index===0?1:0;this.prefetchDay(other)
 }
 place(smooth,drag=0){if(!this.phone||!this.paint)return;const w=this.phone.clientWidth,h=this.phone.clientHeight,range=Math.max(0,Math.max(w,h*4)-w);const count=Math.max(1,(this.stops?.length||1)-1);const x=Math.max(0,Math.min(range,range*this.step/count+Math.max(-range/count,Math.min(range/count,drag))));this.paint.style.transition=smooth&&!this.reduce.matches?"transform 390ms cubic-bezier(.22,.7,.32,1)":"none";this.paint.style.transform="translate3d("+(-x)+"px,0,0)"}
 setMode(mode){
  this.mode=mode;
  if(this.menuButton)this.menuButton.hidden=mode==="growth";
  if(this.growthBack)this.growthBack.hidden=mode!=="growth";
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
  const actions=el("section","nh-family-section nh-account-actions"),row=el("div","nh-family-footer");
  actions.append(el("h3","","Account"),button("nh-family-item","Change password",()=>{this.close();this.onPassword()}));
  if(this.familyReturn||this.step>0||this.days.length)row.append(button("nh-pill nh-family-back","← Back to journey",()=>this.returnFromFamily()));
  row.append(button("nh-pill nh-primary","Sign out",()=>this.onSignOut()));actions.append(row);body.append(actions)
 }
 updateHeader(s){
  const family=s.type==="family",canReturn=!!(this.familyReturn||this.step>0||this.days.length);
  if(this.menuButton)this.menuButton.disabled=family&&!canReturn;
  if(this.headerLabel)this.headerLabel.textContent=family?"Back to journey":"Family & days";
  if(this.menuButton)this.menuButton.setAttribute("aria-label",family?"Back to journey":"Open family and recent days");
  if(this.menuCalendar)this.menuCalendar.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(family?'<path d="M20 12H4M10 6l-6 6 6 6"/>':icons.menu)+'</svg>';
  if(family){this.sessionDate.textContent="Your family";this.sessionDate.removeAttribute("datetime");this.sessionDate.hidden=false}
  else if(this.mode==="growth"){this.sessionDate.textContent="My growth";this.sessionDate.removeAttribute("datetime");this.sessionDate.hidden=false}
  else if(this.day){this.sessionDate.textContent=shortDate(this.day.attendance_date);this.sessionDate.dateTime=String(this.day.attendance_date).slice(0,10);this.sessionDate.hidden=false}
  else{this.sessionDate.textContent="My journey";this.sessionDate.removeAttribute("datetime");this.sessionDate.hidden=false}
 }
 renderChapterNav(){
  const s=this.stops[this.step];if(!s)return;
  this.nav.hidden=false;this.nav.replaceChildren();
  const line=el("div","nh-nav-line"),label=el("span","nh-nav-name",s.title||(s.type==="gallery"?"Photos and videos":s.label)||"Memories");
  label.setAttribute("aria-live","polite");label.title=label.textContent;line.append(label);
  if(this.mode!=="growth"&&this.step===this.stops.length-1&&this.dayIndex+1<this.days.length)line.append(button("nh-nav-action","Earlier day",()=>this.openDay(this.dayIndex+1)));
  else if(this.mode!=="growth"&&this.step===0&&this.dayIndex>0)line.append(button("nh-nav-action","More recent day",()=>this.openDay(this.dayIndex-1,true)));
  this.nav.append(line);
  const dots=el("div","nh-chapter-dots");dots.setAttribute("role","group");dots.setAttribute("aria-label","Choose a chapter");
  this.stops.forEach((stop,i)=>{
   const name=stop.title||(stop.type==="gallery"?"Photos and videos":stop.label)||"Memories",b=button("nh-chapter-dot","",()=>{if(this.loadingDay||this.dialog.open)return;this.step=i;this.render(true);this.nav.querySelectorAll(".nh-chapter-dot")[i]?.focus({preventScroll:true})});
   b.append(el("span","nh-dot-mark"));b.setAttribute("aria-label",name+" ("+(i+1)+" of "+this.stops.length+")");b.title=name;
   if(i===this.step)b.setAttribute("aria-current","step");dots.append(b)
  });
  this.nav.append(dots);
  // Long sessions keep every stop accessible in a horizontally scrollable row.
  const current=dots.children[this.step];if(current)dots.scrollLeft=Math.max(0,current.offsetLeft-dots.clientWidth/2+current.offsetWidth/2);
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
  const s=this.stops[this.step];if(!s)return;
  if(this.mode==="daily"&&s.type!=="family")this.familyReturn=null;
  this.message.hidden=true;this.card.hidden=false;this.card.className="nh-"+s.type;this.card.replaceChildren();this.updateHeader(s);this.place(smooth);this.renderChapterNav();
  if(s.type==="development"){window.NestHomeGrowth.render(this.card,s,this.growthModel,()=>this.returnToDays());}else if(s.type==="growthPreview"){this.renderGrowthPreview(s)}else if(s.type==="family"){this.renderFamily(s)}else if(s.type==="gallery"){this.renderAlbum();}else{
    this.card.append(el("small","nh-kicker",s.label));
    if(s.title)this.card.append(el(s.type==="intro"?"h1":"h2","",s.title));
    if(s.heading)this.card.append(el("strong","",s.heading));
    const p=el("p","nh-copy",s.copy);this.card.append(p);if(s.credit)this.card.append(el("div","nh-credit",s.credit));
    if(s.type==="galleryError")this.card.append(button("nh-pill","Try again",()=>this.openDay(this.dayIndex)));
    if(s.type==="intro"&&this.mediaData.media[0]){const b=this.picture(this.mediaData.media[0],"nh-cover");this.card.append(b)}
    this.fitCard()
  }
 }
 fitCard(){
  const card=this.card;if(["nh-growthPreview","nh-family","nh-development"].includes(card?.className))return;const p=card?.querySelector(".nh-copy");if(!p)return;
  const cover=card.querySelector(".nh-cover");
  // Keep the card itself fixed. Prioritize the entire story, then fit the photo.
  p.style.fontSize="";p.style.lineHeight="";p.style.overflowY="hidden";
  if(cover){cover.hidden=false;cover.style.height=""}
  let font=parseFloat(getComputedStyle(p).fontSize);const ratio=parseFloat(getComputedStyle(p).lineHeight)/font||1.4;
  const overflows=()=>p.scrollHeight>p.clientHeight+1||card.scrollHeight>card.clientHeight+1;
  if(cover&&getComputedStyle(cover).display!=="none"&&overflows()){
   const height=cover.clientHeight,extra=Math.max(p.scrollHeight-p.clientHeight,card.scrollHeight-card.clientHeight,0);
   if(height-extra<90)cover.hidden=true;
   else cover.style.height=(height-extra-4)+"px";
  }
  while(overflows()&&font>14){font=Math.max(14,font-.5);p.style.fontSize=font+"px";p.style.lineHeight=(font*ratio)+"px"}
  // Rare unusually long teacher notes remain readable without changing card geometry.
  if(overflows())p.style.overflowY="auto";
 }
 picture(item,cls="nh-print"){const b=button(cls,"",()=>this.viewMedia(item));b.setAttribute("aria-label",item.media_kind==="video"?"Play video":"Open photograph");const url=safeHTTPS(item.thumbnail_url);if(url){const image=el("img");image.src=url;image.alt="";image.draggable=false;image.loading="lazy";image.onerror=()=>{image.remove();b.textContent="Open memory"};b.append(image)}else b.textContent="Open memory";if(item.media_kind==="video")b.append(el("span","nh-video","▶"));return b}
 renderAlbum(){this.card.append(el("small","nh-kicker","Through our eyes"),el("h2","","Photos and videos"));const prints=el("div","nh-prints");for(const item of this.mediaData.media.slice(0,3))prints.append(this.picture(item));this.card.append(prints,button("nh-pill nh-gallery-action","View all "+this.mediaData.total_media+" memories →",()=>this.openGallery()))}
 modal(title,full=false){if(this.dialog.open)this.dialog.close();this.dialog.className=full?"nh-full":"";this.dialog.replaceChildren();if(title)this.dialog.append(el("h2","",title));const close=button("nh-close","×",()=>this.dialog.close());close.setAttribute("aria-label","Close");this.dialog.append(close);this.dialog.showModal();this.updateMotion();return this.dialog}
 dailySnapshot(){return {day:this.day,dayIndex:this.dayIndex,step:this.step,stops:this.stops,theme:this.theme,mediaData:this.mediaData,mediaFailed:this.mediaFailed}}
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
   if(this.stops[this.step]?.type==="family")return this.returnFromFamily();
   this.familyReturn=this.stops?.length&&!this.card.hidden?this.dailySnapshot():null;
   if(!this.days.length){this.openEmptyJourney(true);return}
   const index=this.days.length-1;
   if(this.dayIndex===index&&this.stops.some(s=>s.type==="family")){this.step=this.stops.findIndex(s=>s.type==="family");this.render(true)}
   else return this.openDay(index,true,true)
 }
 async openGallery(){
   const d=this.modal("Photos and videos");const grid=el("div","nh-media-grid"),status=el("p","nh-muted");d.append(grid,status);const rev=this.rev,student=this.child.id,attendance=this.day.attendance_id;
   let page=1,loadMore=null,seen=new Set();
   const current=()=>this.active&&this.rev===rev&&d.open&&grid.isConnected;
   const fetchPage=async()=>{if(!current())return;status.textContent="Opening memories…";if(loadMore)loadMore.disabled=true;
    try{const r=page===1?await this.firstGallery(this.day):await this.get("/child_media_gallery",{student_id:student,attendance_id:attendance,page});if(!current())return;for(const item of arr(r.media)){if(!seen.has(item.id)){seen.add(item.id);grid.append(this.picture(item))}}status.textContent=seen.size+" of "+r.total_media+" memories";if(loadMore)loadMore.remove();if(r.next_page!=null){page=r.next_page;loadMore=button("nh-pill","Show more",fetchPage);d.append(loadMore)}}
    catch(e){if(!current())return;if(e.status===401){this.onSignOut();return}status.textContent="Couldn't load the memories.";if(loadMore)loadMore.remove();loadMore=button("nh-pill","Try again",fetchPage);d.append(loadMore)}
   };await fetchPage();
 }
 async viewMedia(item){
  const d=this.modal("",true),area=el("div");area.id="nh-full-media";area.textContent="Opening memory…";d.append(area,button("nh-pill","Back to photos",()=>this.openGallery()));const rev=this.rev;
  const current=()=>this.active&&rev===this.rev&&d.open&&area.isConnected;
  try{const r=await this.get("/child_media_view",{student_id:this.child.id,media_id:item.id});if(!current())return;
   const url=safeHTTPS(r.media?.media_url);if(!url)throw Error("Missing media");const video=r.media.media_kind==="video",v=el(video?"video":"img");if(video){v.controls=true;v.playsInline=true;v.preload="metadata"}else v.alt="A memory from "+dateString(this.day.attendance_date);v.src=url;v.onerror=()=>{if(current()){area.replaceChildren(el("p","","This memory could not be opened."),button("nh-pill","Try again",()=>this.viewMedia(item)))}};area.replaceChildren(v);
  }catch(e){if(!current())return;if(e.status===401){this.onSignOut();return}area.replaceChildren(el("p","","This memory could not be opened."),button("nh-pill","Try again",()=>this.viewMedia(item)))}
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

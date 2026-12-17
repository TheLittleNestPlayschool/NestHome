(() => {
"use strict";
const el=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!=null)e.textContent=String(value);return e};
const button=(cls,label,fn)=>{const b=el("button",cls,label);b.type="button";b.onclick=fn;return b};
const dayText=v=>{const d=new Date(String(v).slice(0,10)+"T12:00:00");return isNaN(+d)?String(v):d.toLocaleDateString("en-PH",{weekday:"long",month:"long",day:"numeric",year:"numeric"})};
const safeURL=v=>{try{const u=new URL(v);return u.protocol==="https:"?u.href:""}catch{return ""}};
const clean=v=>typeof v==="string"?v.trim():"";
const PAGE_SIZE=10;
function mergeDays(old,incoming){
 const map=new Map(old.map(d=>[String(d.attendance_id),d]));
 for(const d of Array.isArray(incoming)?incoming:[])if(d?.attendance_id!=null)map.set(String(d.attendance_id),d);
 return [...map.values()].sort((a,b)=>String(b.attendance_date).localeCompare(String(a.attendance_date))||Number(b.attendance_id)-Number(a.attendance_id))
}
class NestHomeHistory{
 constructor(j){this.j=j;this.state=null}
 current(s){return this.state===s&&this.j.active&&this.j.rev===s.rev&&String(this.j.child?.id)===s.student&&this.j.dialog.open&&this.j.dialog.className==="nh-album nh-history"}
 close(){const s=this.state;s?.observer?.disconnect();if(s)s.observer=null;this.state=null}
 snapshot(s){return {items:s.items.slice(),next:s.next,legacy:s.legacy,scrollTop:s.scroll?.scrollTop||0,media:new Map(s.media)}}
 open(kind,saved=null){
  if(!this.j.active||!this.j.child||this.j.loadingDay||!["photos","journeys"].includes(kind))return;
  this.close();
  const s={kind,rev:this.j.rev,student:String(this.j.child.id),items:mergeDays(this.j.days,saved?.items),next:saved?saved.next:1,legacy:!!saved?.legacy,scrollTop:saved?.scrollTop||0,media:saved?.media||new Map(),busy:false,error:false,observer:null,pending:new Set()};
  this.state=s;this.render(s);if(s.next===1)this.load(s)
 }
 render(s){
  if(this.state!==s||!this.j.active||this.j.rev!==s.rev||String(this.j.child?.id)!==s.student)return;
  s.observer?.disconnect();
  const d=this.j.dialog,title=s.kind==="photos"?"All photos & videos":"Past journeys";
  d.className="nh-album nh-history";d.setAttribute("aria-label",title);d.replaceChildren();
  const h=el("header","na-head"),head=el("div","na-head-title");head.append(el("h2","",title),el("p","na-date",clean(this.j.child.preferred_name)||clean(this.j.child.name).split(" ")[0]||"Your child"));h.append(head);
  const scroll=el("div","nh-history-scroll");s.scroll=scroll;s.list=el("div","nh-history-list");s.info=el("div","nh-history-info");s.info.setAttribute("role","status");
  scroll.append(s.list,s.info);
  const nav=el("nav","nh-chapter-nav na-context-nav");nav.setAttribute("aria-label","Memory history navigation");
  const line=el("div","nh-nav-line");line.append(button("nh-nav-origin","← Your family",()=>d.close()),el("span","nh-nav-name",title));nav.append(line);
  const dots=this.j.makeChapterDots(this.j.stops,this.j.step,i=>{d.close();this.j.step=i;this.j.render(true)});nav.append(dots);
  s.more=button("nh-pill nh-primary nh-history-more","Earlier days",()=>this.load(s));nav.append(s.more);
  d.append(h,scroll,nav);if(!d.open)d.showModal();this.j.updateMotion();this.renderRows(s);scroll.scrollTop=s.scrollTop||0;this.j.centerChapterDot(dots,this.j.step);this.update(s)
 }
 renderRows(s){
  if(!this.current(s))return;
  s.observer?.disconnect();s.list.replaceChildren();
  const queue=[];s.previewNodes=new Map();
  for(const day of s.items){
   const b=button("nh-history-day","",()=>this.choose(s,day));
   b.setAttribute("aria-label",(s.kind==="photos"?"Open photos from ":"Open journey from ")+dayText(day.attendance_date));
   const row=el("div","nh-history-day-line"),name=el("strong","",dayText(day.attendance_date));row.append(name,el("span","nh-history-chevron","›"));b.append(row);
   if(s.kind==="journeys"){const theme=clean(day.curriculum?.story_main_heading)||clean(day.curriculum?.session_theme);if(theme)b.append(el("span","nh-history-theme",theme))}
   else{
    const previews=el("div","nh-history-previews");b.append(previews);
    const key=String(day.attendance_id),media=s.media.get(key);s.previewNodes.set(key,previews);if(media)this.renderThumbs(previews,media);else{previews.append(el("span","nh-history-meta","View photos & videos"));queue.push({day,previews})}
   }
   s.list.append(b)
  }
  if(s.kind==="photos"&&typeof IntersectionObserver==="function"){
   const byNode=new Map(queue.map(item=>[item.previews,item.day]));
   s.observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){const day=byNode.get(e.target);s.observer?.unobserve(e.target);if(day)this.previewDay(s,day,e.target)}},{root:s.scroll,rootMargin:"60px 0px"});
   for(const {previews} of queue)s.observer.observe(previews)
  }else if(s.kind==="photos"){for(const {day,previews} of queue.slice(0,3))this.previewDay(s,day,previews)}
 }
 renderThumbs(previews,r){
  previews.replaceChildren();const items=Array.isArray(r.media)?r.media:[],count=Number(r.total_media)||items.length;
  if(!count){previews.append(el("span","nh-history-meta","No shared photos or videos"));return}
  const strip=el("div","nh-history-thumb-strip");
  for(const m of items.slice(0,3)){const url=safeURL(m.thumbnail_url);if(!url)continue;const box=el("span","nh-history-thumb"),img=el("img");img.src=url;img.alt="";img.loading="lazy";img.draggable=false;img.referrerPolicy="no-referrer";box.append(img);if(m.media_kind==="video")box.append(el("span","","▶"));strip.append(box)}
  if(strip.children.length)previews.append(strip);previews.append(el("span","nh-history-meta",count+" "+(count===1?"memory":"memories")))
 }
 async previewDay(s,day,previews){
  if(!this.current(s))return;const key=String(day.attendance_id);if(s.pending.has(key))return;s.pending.add(key);
  try{const data=await this.j.firstGallery(day);if(this.state!==s||String(this.j.child?.id)!==s.student)return;s.media.set(key,data);if(this.current(s)){const current=s.previewNodes?.get(key)||previews;if(current.isConnected)this.renderThumbs(current,data)}}
  catch(e){if(this.current(s)&&e.status===401)this.j.onSignOut()}
  finally{s.pending.delete(key)}
 }
 update(s){
  if(!this.current(s))return;
  s.more.hidden=s.next==null&&!s.error;s.more.disabled=s.busy;s.more.textContent=s.busy?"Opening earlier days…":s.error?"Try again":"Earlier days";
  s.info.textContent=s.busy?"Opening memory history…":s.error?"Couldn't load earlier days. Please try again.":s.legacy?"Only recent days are available until full history is enabled.":!s.items.length?"No attended sessions yet.":"";
 }
 async load(s){
  if(!this.current(s)||s.busy||s.next==null)return;
  const page=s.next;s.busy=true;s.error=false;this.update(s);
  try{
   const r=await this.j.get("/child_journey",{student_id:s.student,page,per_page:PAGE_SIZE});
   if(this.state!==s||this.j.rev!==s.rev||String(this.j.child?.id)!==s.student)return;
   if(r.child?.id!=null&&String(r.child.id)!==s.student)throw Error("Child unavailable");
   const rows=Array.isArray(r.journey)?r.journey:[],prior=s.items.length;
   s.items=mergeDays(s.items,rows);
   // The existing endpoint silently ignores optional paging parameters. Stop safely until upgraded.
   if(Number(r.current_page)!==page||Number(r.page_size)!==PAGE_SIZE){s.legacy=true;s.next=null}
   else{s.legacy=false;s.next=rows.length===PAGE_SIZE&&(page===1||s.items.length>prior)?page+1:null}
   if(this.current(s)){const y=s.scroll.scrollTop;this.renderRows(s);s.scroll.scrollTop=y}
  }catch(e){if(this.state!==s)return;if(e.status===401){this.j.onSignOut();return}if(page===1&&[400,404,422].includes(e.status)&&s.items.length){s.legacy=true;s.next=null}else s.error=true}
  finally{s.busy=false;this.update(s)}
 }
 choose(s,day){
  if(!this.current(s))return;s.scrollTop=s.scroll.scrollTop||0;
  if(s.kind==="journeys"){this.j.openArchivedJourney(day,this.snapshot(s));return}
  s.observer?.disconnect();
  this.j.album?.open(null,{day,mediaData:s.media.get(String(day.attendance_id)),originLabel:"Photo history",onReturn:()=>{
   if(this.state!==s||this.j.rev!==s.rev)return;this.render(s);if(s.next===1&&!s.busy)this.load(s)
  }})
 }
}
window.NestHomeHistory=NestHomeHistory;
window.NestHomeHistoryUtils={mergeDays};
})();

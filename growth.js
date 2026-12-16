(() => {
"use strict";
const el=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined&&value!==null)e.textContent=String(value);return e};
const arr=v=>Array.isArray(v)?v:[];
const clean=v=>typeof v==="string"?v.trim():"";
const number=v=>v!==null&&v!==undefined&&v!==""&&Number.isFinite(Number(v))?Math.max(0,Number(v)):null;
const str=n=>n===null?"—":new Intl.NumberFormat("en-PH",{maximumFractionDigits:1}).format(n);
const date=v=>{if(!v)return "";const d=typeof v==="number"||/^\d{13}$/.test(String(v))?new Date(Number(v)):new Date(String(v).slice(0,10)+"T12:00:00");return Number.isNaN(+d)?"":d.toLocaleDateString("en-PH",{month:"short",day:"numeric",year:"numeric"})};
const chapters=[
 {title:"Finding my voice",codes:["literacy","oral_lang","receptive_lang"]},
 {title:"Making sense of my world",codes:["numeracy"]},
 {title:"Look what I can do",codes:["gross_motor","fine_motor"]},
 {title:"My wonderful imagination",codes:["creative_arts"]},
 {title:"Becoming more confident",codes:["personal"]},
 {title:"Discovering the world",codes:["my_world"]}
];
const names={literacy:"Literacy",oral_lang:"Oral language",receptive_lang:"Listening & understanding",numeracy:"Numeracy",gross_motor:"Gross motor",fine_motor:"Fine motor",creative_arts:"Creative arts",personal:"Personal growth",my_world:"My world"};
function model(data){
 if(data?.success!==true||!data.child||!Array.isArray(data.categories)||!Array.isArray(data.badges)||!Array.isArray(data.earned_badges))throw Error("Incomplete growth data");
 const definitions=new Map(data.badges.map(b=>[String(b.id),b]));
 const earned=new Map();for(const item of data.earned_badges){const k=String(item.badge_id);if(!earned.has(k))earned.set(k,item)}
 const categories={};
 for(const [code,name] of Object.entries(names)){
  const c=data.categories.find(x=>x.code===code),points=number(data.child[code]);
  const levels=data.badges.filter(b=>c&&String(b.development_category_id)===String(c.id)&&(b.is_active===true||b.is_active===1||b.is_active==="true"||b.is_active==="1")).sort((a,b)=>Number(a.award_threshold)-Number(b.award_threshold));
  const achieved=levels.filter(b=>earned.has(String(b.id)));
  const next=levels.find(b=>!earned.has(String(b.id)));
  const current=achieved[achieved.length-1];
  categories[code]={code,name:clean(c?.award_short_name)||name,description:clean(c?.award_parent_description),points,levels,achieved,next,current,earned};
 }
 return {child:data.child,attended:number(data.attended_sessions),hours:number(data.child.my_hours),categories,achievements:[...earned.values()].map(item=>({item,badge:definitions.get(String(item.badge_id))})).filter(x=>x.badge),moments:arr(data.moments).filter(m=>clean(m.moment))};
}
function bars(c){
 const row=el("div","ng-meter");row.setAttribute("role","img");
 row.setAttribute("aria-label",c.achieved.length+" milestones celebrated"+(c.next?", growing toward the next milestone":""));
 if(!c.levels.length){row.append(el("span","ng-small","Progress unavailable"));return row}
 for(let k=0;k<c.levels.length;k++){
  const b=c.levels[k],seg=el("span","ng-segment"),fill=el("i"),start=k?Number(c.levels[k-1].award_threshold):0,end=Number(b.award_threshold);
  let pct=c.earned.has(String(b.id))?100:0;
  if(b===c.next&&c.points!==null&&Number.isFinite(end)&&end>start)pct=Math.min(98,Math.max(0,100*(c.points-start)/(end-start)));
  fill.style.width=pct+"%";seg.append(fill);row.append(seg)
 }
 return row
}
function cardCategory(c,expanded){
 const box=el("section","ng-domain");box.append(el("h3","",c.name),bars(c));
 box.append(el("p","ng-milestone",clean(c.current?.parent_title)||(c.points===null?"Progress not yet available":c.points>0?"My journey is beginning":"Ready for my first discoveries")));
 if(expanded&&c.description)box.append(el("p","ng-explain",c.description));
 if(expanded&&c.current?.parent_message)box.append(el("p","ng-explain",c.current.parent_message));
 box.append(el("p","ng-small",c.levels.length?(c.achieved.length+" "+(c.achieved.length===1?"milestone":"milestones")+" celebrated"+(c.next?(expanded?" · Next: "+clean(c.next.parent_title):" · Next milestone growing"):" · All milestones celebrated")):"Milestones not yet available"));
 return box
}
function plant(c){
 const node=el("div","ng-plant"),n=c.achieved.length;
 const size=c.levels.length?Math.min(1,(n+(c.next&&c.points!==null&&Number(c.next.award_threshold)>0?Math.min(.9,Math.max(0,(c.points-(n?Number(c.achieved[n-1].award_threshold):0))/(Number(c.next.award_threshold)-(n?Number(c.achieved[n-1].award_threshold):0)))):0))/c.levels.length):0;
 const canvas=el("canvas","ng-plant-art");canvas.width=84;canvas.height=82;canvas.setAttribute("aria-hidden","true");const ctx=canvas.getContext("2d");if(ctx){
  const h=12+size*52;ctx.strokeStyle="#597a47";ctx.lineWidth=2.4;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(42,74);ctx.quadraticCurveTo(39,74-h/2,43,74-h);ctx.stroke();
  if(c.points!==null&&c.points>0||n>0){const count=Math.min(7,2+n);for(let j=0;j<count;j++){const side=j%2?1:-1,y=72-(j+1)*h/(count+1);ctx.fillStyle=j%2?"#86a56b":"#587f47";ctx.beginPath();ctx.ellipse(42+side*7,y,9,3.6,side*-0.55,0,Math.PI*2);ctx.fill()}}
  if(n){ctx.fillStyle="#dba65f";ctx.beginPath();ctx.arc(43,74-h,3.8+Math.min(n,4),0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff1b6";ctx.beginPath();ctx.arc(43,74-h,2.8,0,Math.PI*2);ctx.fill()}
 }
 node.append(canvas,el("span","",c.name));node.setAttribute("aria-label",c.name+", "+n+" milestones celebrated");return node
}
const stat=(value,label)=>{const d=el("div","ng-stat");d.append(el("strong","",str(value)),el("span","",label));return d};
function stops(m){
 const name=clean(m.child.preferred_name)||clean(m.child.name).split(" ")[0]||"My";
 return [{type:"development",kind:"overview",label:"My growing story",title:"Look how "+name+" has grown"},...chapters.map((c,i)=>({type:"development",kind:"chapter",label:"My growing story",...c})),{type:"development",kind:"celebrate",label:"My growing story",title:"Celebrating my journey"}];
}
function render(card,s,m,openMemories){
 card.append(el("small","nh-kicker",s.label),el(s.kind==="overview"?"h1":"h2","",s.title));
 const body=el("div","ng-body");card.append(body);
 if(s.kind==="overview"){
  const metrics=el("div","ng-metrics");metrics.append(stat(m.attended,"Sessions attended"),stat(m.hours,"Learning hours"),stat(m.achievements.length,"Milestones"));body.append(metrics);
  const garden=el("div","ng-garden");for(const c of Object.values(m.categories))garden.append(plant(c));body.append(garden,el("p","ng-small","Each plant reflects recorded learning experiences and milestones, not a grade or a test of mastery."));
 }else if(s.kind==="chapter"){
  const list=el("div","ng-domains");for(const code of s.codes)list.append(cardCategory(m.categories[code],s.codes.length===1));body.append(list);
  body.append(el("p","ng-small","Milestones celebrate recorded learning experiences, not tests of mastery."));
 }else{
  const awards=el("section","ng-celebration");awards.append(el("h3","","Latest milestones"));
  if(!m.achievements.length)awards.append(el("p","ng-explain","The first milestones will appear as they are earned."));
  for(const {item,badge} of m.achievements.slice(0,3)){const r=el("div","ng-event");r.append(el("strong","",clean(badge.parent_title)||"A little milestone"),el("span","",date(item.earned_at)||"Milestone earned"));awards.append(r)}body.append(awards);
  const moments=el("section","ng-celebration");moments.append(el("h3","","From the teacher"));const note=m.moments[0];if(note){moments.append(el("p","ng-explain",note.moment),el("p","ng-small",date(note.session_date||note.created_at)))}else moments.append(el("p","ng-explain","Teacher observations will appear here when recorded."));body.append(moments);
  const back=el("button","nh-pill","Back to daily memories");back.type="button";back.onclick=openMemories;card.append(back);
 }
}
window.NestHomeGrowth={model,stops,render};
})();

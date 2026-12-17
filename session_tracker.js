/*   NestHome usage tracking*/
(()=>{"use strict";
const URL="https://x58r-xped-p4y6.n7e.xano.io/api:CtKbJllm/usage_session_save",IDLE=60000,MAX=400;
let s=null,token=null,lastTick=0,lastInput=0,visible=!document.hidden,timer=null,chapter="";
function tick(){if(!s)return;const now=Date.now();if(visible)s.active_duration_ms+=Math.max(0,Math.min(now,lastInput+IDLE)-lastTick);lastTick=now;s.total_duration_ms=Math.max(0,now-s.started_at);s.active_duration_ms=Math.min(s.active_duration_ms,s.total_duration_ms)}
function event(name,data={}){if(!s||s.is_complete||s.events.length>=MAX-1)return;tick();s.events.push({event:name,timestamp:Date.now(),...data});s.event_count=s.events.length;s.last_event_at=s.events.at(-1).timestamp}
function save(){if(!s||!token)return;tick();s.viewport_width=innerWidth;s.viewport_height=innerHeight;const body=JSON.stringify(s);fetch(URL,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body,keepalive:new Blob([body]).size<60000}).catch(()=>{})}
function end(reason){if(!s)return;event("session_end",{reason});s.ended_at=Date.now();s.end_reason=reason;s.is_complete=true;save();clearInterval(timer);s=null;token=null;chapter=""}
function start(id){if(!id)return;if(s&&s.student_id===Number(id))return;if(s)end("child_change");try{token=localStorage.getItem("nesthome.authToken.v1")}catch(_){}if(!token)return;const now=Date.now(),ua=navigator.userAgent;visible=!document.hidden;lastTick=lastInput=now;chapter="";s={session_uuid:crypto.randomUUID(),schema_version:1,student_id:Number(id),started_at:now,ended_at:null,last_event_at:now,total_duration_ms:0,active_duration_ms:0,event_count:0,end_reason:"",is_complete:false,app_version:"1.0",device_type:/iPad|Tablet/i.test(ua)?"tablet":/Mobile|Android/i.test(ua)?"mobile":"desktop",platform:/Android/i.test(ua)?"Android":/iPhone|iPad/i.test(ua)?"iOS":/Windows/i.test(ua)?"Windows":/Mac/i.test(ua)?"macOS":"other",browser:/Edg/i.test(ua)?"Edge":/Firefox/i.test(ua)?"Firefox":/Chrome|CriOS/i.test(ua)?"Chrome":/Safari/i.test(ua)?"Safari":"other",screen_width:screen.width,screen_height:screen.height,viewport_width:innerWidth,viewport_height:innerHeight,language:navigator.language||"",timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"",online_at_start:navigator.onLine,session_context:{},events:[]};event("session_start");save();timer=setInterval(save,30000)}
function view(type,attendance,step,mode){const key=[type,attendance,step,mode].join(":");if(key===chapter)return;chapter=key;event("chapter_view",{chapter_type:String(type),attendance_id:Number(attendance)||0,chapter_index:Number(step)||0,mode:String(mode)})}
function activity(){tick();lastInput=Date.now()}
for(const name of ["pointerdown","keydown","scroll","touchstart"])window.addEventListener(name,activity,{passive:true,capture:true});
document.addEventListener("visibilitychange",()=>{tick();visible=!document.hidden;if(visible)lastInput=Date.now();event(visible?"app_foreground":"app_background");save()});
window.addEventListener("pagehide",e=>{if(e.persisted)save();else end("page_exit")});window.addEventListener("online",save);
window.NestHomeUsage={start,end,event,view};
})();

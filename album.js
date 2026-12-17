(() => {
"use strict";
const el=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined&&value!==null)e.textContent=String(value);return e};
const button=(cls,label,fn)=>{const b=el("button",cls,label);b.type="button";b.onclick=fn;return b};
const list=v=>Array.isArray(v)?v:[];
const clean=v=>typeof v==="string"?v.trim():"";
const safeURL=value=>{try{const u=new URL(value);return u.protocol==="https:"?u.href:""}catch{return ""}};
const displayDate=v=>{const d=new Date(String(v).slice(0,10)+"T12:00:00");return isNaN(+d)?"":d.toLocaleDateString("en-PH",{month:"long",day:"numeric",year:"numeric"})};
const isVideo=m=>m?.media_kind==="video"||String(m?.mime_type||"").startsWith("video/");
const filename=(m,date)=>{const extensions={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/heic":"heic","image/heif":"heif","image/gif":"gif","video/mp4":"mp4","video/quicktime":"mov","video/webm":"webm","video/3gpp":"3gp","video/x-m4v":"m4v"};return "Little-Nest-"+String(date).slice(0,10).replace(/[^0-9-]/g,"")+"-"+String(m.id).replace(/[^0-9a-z_-]/gi,"")+(extensions[m.mime_type]?"."+extensions[m.mime_type]:isVideo(m)?".mp4":".jpg")};
const captionFor=day=>{const c=day?.curriculum||{};const value=clean(c.story_main_heading)||clean(c.session_theme)||clean(c.lesson_1_title);return (value?"A day of discovery: "+value:"Little moments, big discoveries at The Little Nest.").slice(0,140)};
function mergeMedia(items,incoming){
 const map=new Map(items.map((m,i)=>[String(m.id),i]));
 for(const m of list(incoming)){if(m?.id==null)continue;const key=String(m.id);if(map.has(key)){const i=map.get(key);items[i]={...items[i],...m}}else{map.set(key,items.length);items.push(m)}}
 return items
}
function loadImage(src){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error("Image could not be opened"));img.src=src})}
async function imageFromBlob(blob){const url=URL.createObjectURL(blob);try{return await loadImage(url)}finally{URL.revokeObjectURL(url)}}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function contain(ctx,img,x,y,w,h){
 const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
 if(!iw||!ih)throw Error("Image unavailable");
 const scale=Math.min(w/iw,h/ih);
 ctx.drawImage(img,x+(w-iw*scale)/2,y+(h-ih*scale)/2,iw*scale,ih*scale)
}
function wrap(ctx,value,width){
 const words=value.trim().split(/\s+/).filter(Boolean),lines=[];let line="";
 for(const word of words){
  const pieces=[];let part="";
  for(const char of word){if(part&&ctx.measureText(part+char).width>width){pieces.push(part);part=""}part+=char}
  if(part)pieces.push(part);
  for(const piece of pieces){const candidate=line?line+" "+piece:piece;if(line&&ctx.measureText(candidate).width>width){lines.push(line);line=piece}else line=candidate}
 }
 if(line)lines.push(line);return lines
}
function drawPost(canvas,photo,logo,caption){
 const W=1080,H=photo.naturalWidth>=photo.naturalHeight?1080:1350;
 canvas.width=W;canvas.height=H;const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image creation unavailable");
 ctx.fillStyle="#f8f7ee";ctx.fillRect(0,0,W,H);
 ctx.strokeStyle="#557a59";ctx.lineWidth=10;ctx.strokeRect(18,18,W-36,H-36);
 ctx.save();ctx.beginPath();ctx.arc(104,94,55,0,Math.PI*2);ctx.clip();ctx.drawImage(logo,49,39,110,110);ctx.restore();
 ctx.fillStyle="#244b35";ctx.font="48px Georgia, serif";ctx.fillText("The Little Nest",184,88);
 ctx.font="21px system-ui, sans-serif";ctx.fillStyle="#54745d";ctx.fillText("P L A Y S C H O O L",187,120);
 ctx.fillStyle="#dbe9d4";ctx.fillRect(48,158,W-96,H-346);
 contain(ctx,photo,48,158,W-96,H-346);
 ctx.fillStyle="#244b35";const message=caption.trim()||"Little moments, big discoveries.";let size=39,lines;
 do{ctx.font=size+"px Georgia, serif";lines=wrap(ctx,message,W-120);if(lines.length<=3)break;size-=2}while(size>=22);
 if(lines.length>3){lines=lines.slice(0,3);let line=lines[2];while(line&&ctx.measureText(line+"…").width>W-120)line=line.slice(0,-1);lines[2]=line+"…"}
 const leading=size*1.16;ctx.textAlign="center";const start=H-154+(3-lines.length)*leading/2;
 lines.forEach((line,i)=>ctx.fillText(line,W/2,start+i*leading,W-120));ctx.textAlign="start";
 return canvas
}
class NestHomeAlbum{
 constructor(journey){this.j=journey;this.state=null}
 current(s){return this.state===s&&this.j.active&&this.j.rev===s.rev&&String(this.j.child?.id)===String(s.student)&&this.j.dialog.open}
 close(){const s=this.state;if(s){s.abort.abort();s.selection++;s.composer=null;this.state=null}}
 open(selected){
  if(!this.j.day||!this.j.child||!this.j.active||this.j.loadingDay)return;
  this.close();const day=this.j.day,dialog=this.j.dialog;
  const s={rev:this.j.rev,student:this.j.child.id,attendance:day.attendance_id,date:day.attendance_date,day,items:[],selectedId:selected?.id!=null?String(selected.id):null,index:-1,total:Number(this.j.mediaData?.total_media)||0,next:1,seenPages:new Set(),busy:false,abort:new AbortController(),selection:0,detail:null,composer:null};
  mergeMedia(s.items,this.j.mediaData?.media);this.state=s;
  if(s.selectedId==null&&s.items.length)s.selectedId=String(s.items[0].id);
  dialog.className="nh-album";dialog.setAttribute("aria-label","Photos and videos from "+displayDate(s.date));dialog.replaceChildren();
  const head=el("header","na-head"),title=el("div","na-head-title");title.append(el("h2","","Photos & videos"),el("p","na-date",displayDate(s.date)));head.append(title,button("nh-pill na-back","← Back to journey",()=>dialog.close()));
  s.main=el("div","na-main");
  s.viewer=el("div","na-viewer");s.viewer.setAttribute("aria-live","polite");
  const controls=el("div","na-controls");s.prev=button("nh-pill na-arrow","‹",()=>this.advance(s,-1));s.prev.setAttribute("aria-label","Previous memory");
  s.nextButton=button("nh-pill na-arrow","›",()=>this.advance(s,1));s.nextButton.setAttribute("aria-label","Next memory");
  s.counter=el("span","na-count","Opening memories…");controls.append(s.prev,s.counter,s.nextButton);
  s.strip=el("div","na-strip");s.strip.setAttribute("aria-label","Choose a memory");
  s.progress=el("div","na-progress");s.progress.setAttribute("role","status");
  const actions=el("div","na-actions");
  s.download=button("nh-pill na-download","Download",()=>this.download(s));s.download.disabled=true;
  s.post=button("nh-pill nh-primary na-post","Create Facebook post",()=>this.openComposer(s));s.post.disabled=true;
  actions.append(s.download,s.post);
  s.actionInfo=el("div","na-action-info");s.actionInfo.setAttribute("role","status");
  s.main.append(s.viewer,controls,s.strip,s.progress,s.actionInfo,actions);dialog.append(head,s.main);
  if(!dialog.open)dialog.showModal();this.j.updateMotion();
  s.viewer.addEventListener("pointerdown",e=>{if(!e.isPrimary||s.composer)return;if(e.target.tagName==="VIDEO"&&e.clientY>e.target.getBoundingClientRect().bottom-60)return;s.drag={x:e.clientX,y:e.clientY}});
  s.viewer.addEventListener("pointerup",e=>{if(!s.drag)return;const d=s.drag;s.drag=null;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))this.advance(s,dx<0?1:-1)});
  s.viewer.addEventListener("pointercancel",()=>s.drag=null);
  this.refreshStrip(s);
  const ix=s.items.findIndex(m=>String(m.id)===s.selectedId);if(ix>=0)this.select(s,ix);else s.viewer.append(el("p","","Opening memories…"));
  this.loadPages(s);
 }
 refreshStrip(s){
  if(!this.current(s))return;
  // Reuse the existing thumbnails to avoid reloading them when browsing.
  const children=Array.from(s.strip.children);
  s.items.forEach((m,i)=>{
   let b=children[i];if(!b||b.dataset.mediaId!==String(m.id)){
    b=button("na-thumb","",()=>this.select(s,i));b.dataset.mediaId=String(m.id);
    const url=safeURL(m.thumbnail_url);if(url){const img=el("img");img.alt="";img.src=url;img.loading="lazy";img.draggable=false;img.referrerPolicy="no-referrer";img.onerror=()=>{img.hidden=true;b.classList.add("na-no-thumb")};b.append(img)}else b.classList.add("na-no-thumb");
    if(isVideo(m))b.append(el("span","na-video-badge","▶"));
    b.setAttribute("aria-label",(isVideo(m)?"Video ":"Photo ")+(i+1));if(children[i])children[i].replaceWith(b);else s.strip.append(b)
   }else{const img=b.querySelector("img"),url=safeURL(m.thumbnail_url);if(img&&url&&img.getAttribute("src")!==url){img.src=url;img.hidden=false;b.classList.remove("na-no-thumb")}}
   if(i===s.index)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");
  });
  this.updateControls(s)
 }
 updateControls(s){
  s.prev.disabled=s.index<=0;s.nextButton.disabled=s.index<0||s.index>=s.items.length-1;
  s.counter.textContent=s.index>=0?(s.index+1)+" of "+Math.max(s.total,s.items.length):s.items.length?"Choose a memory":"No memories";
 }
 async loadPages(s){
  if(!this.current(s)||s.busy||s.next==null)return;
  s.busy=true;
  try{
   while(this.current(s)&&s.next!=null){
    const page=s.next;if(s.seenPages.has(String(page))){s.next=null;break}
    s.progress.replaceChildren(el("span","","Loading memories…"));
    const r=page===1?await this.j.firstGallery(s.day):await this.j.get("/child_media_gallery",{student_id:s.student,attendance_id:s.attendance,page});
    if(!this.current(s))return;
    s.seenPages.add(String(page));mergeMedia(s.items,r.media);s.total=Math.max(s.items.length,Number(r.total_media)||0);s.next=r.next_page??null;
    if(s.index<0&&s.items.length){const i=s.items.findIndex(m=>String(m.id)===s.selectedId);this.select(s,i>=0?i:0)}
    this.refreshStrip(s);
   }
   if(this.current(s)){s.progress.replaceChildren();if(!s.items.length)s.viewer.replaceChildren(el("p","","No photos or videos have been shared for this day."))}
  }catch(e){
   if(!this.current(s))return;if(e.status===401){this.j.onSignOut();return}
   s.progress.replaceChildren(el("span","","Couldn't load all memories."),button("nh-pill na-retry","Retry",()=>this.loadPages(s)));
  }finally{s.busy=false}
 }
 advance(s,dir){if(!this.current(s)||s.composer)return;const i=s.index+dir;if(i>=0&&i<s.items.length)this.select(s,i)}
 onKey(e){const s=this.state;if(!s||!this.current(s)||s.composer||e.target?.tagName==="VIDEO")return;if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();this.advance(s,e.key==="ArrowLeft"?-1:1)}}
 async select(s,i){
  if(!this.current(s)||s.composer||i<0||i>=s.items.length)return;
  const m=s.items[i],seq=++s.selection;s.index=i;s.selectedId=String(m.id);s.detail=null;s.download.disabled=true;s.post.disabled=true;s.post.hidden=isVideo(m);s.actionInfo.replaceChildren();
  s.viewer.replaceChildren(el("p","","Opening "+(isVideo(m)?"video":"photo")+"…"));
  const children=Array.from(s.strip.children);children.forEach((b,k)=>{if(k===i)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current")});
  const thumb=children[i];if(thumb)s.strip.scrollLeft=Math.max(0,thumb.offsetLeft-(s.strip.clientWidth-thumb.offsetWidth)/2);
  this.updateControls(s);
  try{
   const reply=await this.j.get("/child_media_view",{student_id:s.student,media_id:m.id});
   if(!this.current(s)||seq!==s.selection)return;
   const media=reply.media;if(!media||String(media.id)!==String(m.id)||!safeURL(media.media_url))throw Error("Media unavailable");
   s.detail={media:{...m,...media},url:safeURL(media.media_url),until:Date.now()+Math.min(8*60,Math.max(30,Number(reply.expires_in||900)-30))*1000};
   const video=isVideo(s.detail.media),v=el(video?"video":"img","na-full-media");
   v.referrerPolicy="no-referrer";v.draggable=false;if(video){v.controls=true;v.playsInline=true;v.preload="metadata"}else v.alt="A memory from "+displayDate(s.date);
   v.onerror=()=>{if(this.current(s)&&seq===s.selection&&!s.composer){s.viewer.replaceChildren(el("p","","This memory could not be opened."),button("nh-pill","Try again",()=>this.select(s,i)))}};
   v.src=s.detail.url;s.viewer.replaceChildren(v);s.download.disabled=false;s.post.hidden=video;s.post.disabled=video;
  }catch(e){
   if(!this.current(s)||seq!==s.selection)return;if(e.status===401){this.j.onSignOut();return}
   s.viewer.replaceChildren(el("p","","This memory could not be opened."),button("nh-pill","Try again",()=>this.select(s,i)))
  }
 }
 async freshDetail(s,seq){
  const selected=s.detail;if(!selected||seq!==s.selection||!this.current(s))throw Error("No memory selected");
  if(selected.until>Date.now())return selected;
  const r=await this.j.get("/child_media_view",{student_id:s.student,media_id:selected.media.id});
  if(!this.current(s)||seq!==s.selection||String(r.media?.id)!==String(selected.media.id)||!safeURL(r.media?.media_url))throw Error("Media unavailable");
  return s.detail={media:{...selected.media,...r.media},url:safeURL(r.media.media_url),until:Date.now()+Math.min(480,Math.max(30,Number(r.expires_in||900)-30))*1000}
 }
 originalLink(detail,label){const a=el("a","na-original-link",label);a.href=detail.url;a.target="_blank";a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";return a}
 async download(s){
  if(!this.current(s)||!s.detail||s.download.disabled)return;
  const seq=s.selection;s.download.disabled=true;s.actionInfo.textContent="Preparing download…";let detail;
  try{
   detail=await this.freshDetail(s,seq);if(!this.current(s)||seq!==s.selection)return;
   // Avoid buffering a very large video in mobile browser memory.
   if(isVideo(detail.media)&&Number(detail.media.file_size)>64*1024*1024)throw Error("Large video");
   const r=await fetch(detail.url,{mode:"cors",credentials:"omit",referrerPolicy:"no-referrer",signal:s.abort.signal});
   if(!r.ok)throw Error("Download unavailable");const blob=await r.blob();
   if(!this.current(s)||seq!==s.selection)return;
   downloadBlob(blob,filename(detail.media,s.date));s.actionInfo.textContent="Download requested.";
  }catch(e){
   if(!this.current(s)||seq!==s.selection)return;if(e.status===401){this.j.onSignOut();return}
   if(detail)s.actionInfo.replaceChildren(el("span","","Use your browser’s save option: "),this.originalLink(detail,"Open original"));else s.actionInfo.textContent="Couldn’t prepare the download. Please try again."
  }finally{if(this.current(s)&&seq===s.selection)s.download.disabled=false}
 }
 async openComposer(s){
  if(!this.current(s)||!s.detail||isVideo(s.detail.media)||s.composer)return;
  const seq=s.selection,dialog=this.j.dialog,view=el("div","na-composer"),head=el("header","na-compose-head");
  const title=el("h2","","Create Facebook post"),back=button("nh-pill na-back","← Back to album",()=>this.closeComposer(s));head.append(title,back);
  const body=el("div","na-compose-body"),preview=el("div","na-post-preview"),status=el("p","na-compose-status","Preparing your picture…");preview.append(status);body.append(preview);
  const captionLabel=el("label","na-caption-label","Caption"),caption=el("textarea","na-caption");caption.maxLength=140;caption.rows=2;caption.value=captionFor(s.day);captionLabel.append(caption);
  const permission=el("label","na-permission"),check=el("input");check.type="checkbox";permission.append(check,el("span","","I have permission to share everyone shown in this photograph."));
  const footer=el("div","na-actions"),save=button("nh-pill na-download","Download post",()=>{if(s.composer===c&&c.file&&check.checked)downloadBlob(c.file,c.file.name)}),share=button("nh-pill nh-primary na-share","Share post",()=>this.sharePost(s,c));
  save.disabled=share.disabled=true;share.hidden=true;footer.append(save,share);
  const feedback=el("p","na-compose-feedback");feedback.setAttribute("role","status");
  body.append(captionLabel,permission,feedback);view.append(head,body,footer);
  const c={view,caption,check,save,share,feedback,preview,canvas:el("canvas","na-post-canvas"),photo:null,logo:null,file:null,revision:0,seq};s.composer=c;s.main.hidden=true;dialog.querySelector(".na-head").hidden=true;dialog.append(view);
  const live=()=>this.current(s)&&s.composer===c&&seq===s.selection;
  check.onchange=()=>this.composerButtons(c);caption.oninput=()=>{if(c.photo&&c.logo)this.renderPost(s,c)};
  try{
   const detail=await this.freshDetail(s,seq);const res=await fetch(detail.url,{mode:"cors",credentials:"omit",referrerPolicy:"no-referrer",signal:s.abort.signal});if(!res.ok)throw Error("Photo unavailable");
   const blob=await res.blob();if(!live())return;
   const [photo,logo]=await Promise.all([imageFromBlob(blob),loadImage("assets/nh_logo.webp")]);if(!live())return;
   c.photo=photo;c.logo=logo;preview.replaceChildren(c.canvas);this.renderPost(s,c);
  }catch(e){
   if(!live())return;if(e.status===401){this.j.onSignOut();return}
   preview.replaceChildren(el("p","","We couldn't prepare this post. Please return to the album and try again."));feedback.textContent="The original photograph must be available for image creation.";
  }
 }
 composerButtons(c){
  const ready=!!c.file&&c.check.checked;
  c.save.disabled=!ready;let shareable=false;try{shareable=!!c.file&&typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&navigator.canShare({files:[c.file]})}catch{}
  c.share.hidden=!shareable;c.share.disabled=!ready||!shareable;
 }
 renderPost(s,c){
  if(!this.current(s)||s.composer!==c)return;
  const version=++c.revision;c.file=null;this.composerButtons(c);
  try{
   drawPost(c.canvas,c.photo,c.logo,c.caption.value.slice(0,140));
   c.canvas.toBlob(blob=>{
    if(!this.current(s)||s.composer!==c||c.revision!==version)return;
    if(!blob){c.feedback.textContent="Couldn't create the image. Please try again.";return}
    c.file=new File([blob],"Little-Nest-post.jpg",{type:"image/jpeg"});c.feedback.textContent="";this.composerButtons(c);
    if(c.share.hidden)c.feedback.textContent="Download the post image and upload it to Facebook.";
   },"image/jpeg",.92)
  }catch(e){c.feedback.textContent="Couldn't create the image. Please try again."}
 }
 async sharePost(s,c){
  if(!this.current(s)||s.composer!==c||!c.file||!c.check.checked||c.share.disabled)return;
  try{await navigator.share({files:[c.file]});if(this.current(s)&&s.composer===c)c.feedback.textContent="Share sheet closed."}
  catch(e){if(this.current(s)&&s.composer===c&&e.name!=="AbortError")c.feedback.textContent="Sharing wasn't completed. You can download the post instead."}
 }
 closeComposer(s){if(!this.current(s)||!s.composer)return;const c=s.composer;s.composer=null;c.view.remove();s.main.hidden=false;this.j.dialog.querySelector(".na-head").hidden=false}
 onCancel(e){const s=this.state;if(s&&this.current(s)&&s.composer){e.preventDefault();this.closeComposer(s)}}
}
window.NestHomeAlbum=NestHomeAlbum;
window.NestHomeAlbumUtils={mergeMedia,captionFor,filename,drawPost};
})();

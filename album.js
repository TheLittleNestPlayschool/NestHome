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
// Store already-compressed media without recompression. ZIP32 is bounded well below 4GB.
const ZIP_LIMIT=96*1024*1024;
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});
async function zipOriginals(files){
 const encoder=new TextEncoder(),parts=[],directory=[];let offset=0,dirSize=0;
 for(const file of files){
  const name=encoder.encode(file.name),bytes=new Uint8Array(await file.blob.arrayBuffer());
  let crc=0xffffffff;for(const b of bytes)crc=crcTable[(crc^b)&255]^(crc>>>8);crc=(crc^0xffffffff)>>>0;
  const local=new Uint8Array(30+name.length),l=new DataView(local.buffer);
  l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x800,true);l.setUint16(12,33,true);l.setUint32(14,crc,true);l.setUint32(18,bytes.length,true);l.setUint32(22,bytes.length,true);l.setUint16(26,name.length,true);local.set(name,30);
  const central=new Uint8Array(46+name.length),c=new DataView(central.buffer);
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,bytes.length,true);c.setUint32(24,bytes.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);central.set(name,46);
  parts.push(local,file.blob);directory.push(central);offset+=local.length+bytes.length;dirSize+=central.length;
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,dirSize,true);e.setUint32(16,offset,true);
 return new Blob([...parts,...directory,end],{type:"application/zip"})
}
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
function drawPost(canvas,photo,logo,caption,format="facebook"){
 const vertical=format==="tiktok",W=1080,H=vertical?1920:photo.naturalWidth>=photo.naturalHeight?1080:1350;
 const yShift=vertical?150:0,photoY=vertical?318:158,photoX=vertical?64:48,photoW=vertical?876:W-96,photoH=vertical?1000:H-346,center=vertical?502:W/2,captionWidth=vertical?856:W-120;
 canvas.width=W;canvas.height=H;const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image creation unavailable");
 ctx.fillStyle="#f8f7ee";ctx.fillRect(0,0,W,H);
 ctx.strokeStyle="#557a59";ctx.lineWidth=10;ctx.strokeRect(18,18,W-36,H-36);
 ctx.save();ctx.beginPath();ctx.arc(104,94+yShift,55,0,Math.PI*2);ctx.clip();ctx.drawImage(logo,49,39+yShift,110,110);ctx.restore();
 ctx.fillStyle="#244b35";ctx.font="48px Georgia, serif";ctx.fillText("The Little Nest",184,88+yShift);
 ctx.font="21px system-ui, sans-serif";ctx.fillStyle="#54745d";ctx.fillText("P L A Y S C H O O L",187,120+yShift);
 ctx.fillStyle="#dbe9d4";ctx.fillRect(photoX,photoY,photoW,photoH);
 contain(ctx,photo,photoX,photoY,photoW,photoH);
 ctx.fillStyle="#244b35";const message=caption.trim()||"Little moments, big discoveries.";let size=39,lines;
 do{ctx.font=size+"px Georgia, serif";lines=wrap(ctx,message,captionWidth);if(lines.length<=3)break;size-=2}while(size>=22);
 if(lines.length>3){lines=lines.slice(0,3);let line=lines[2];while(line&&ctx.measureText(line+"…").width>captionWidth)line=line.slice(0,-1);lines[2]=line+"…"}
 const leading=size*1.16;ctx.textAlign="center";const start=(vertical?1430:H-154)+(3-lines.length)*leading/2;
 lines.forEach((line,i)=>ctx.fillText(line,center,start+i*leading,captionWidth));ctx.textAlign="start";
 return canvas
}
class NestHomeAlbum{
 constructor(journey){this.j=journey;this.state=null}
 current(s){return this.state===s&&this.j.active&&this.j.rev===s.rev&&String(this.j.child?.id)===String(s.student)&&this.j.dialog.open}
 close(){const s=this.state;if(s){s.abort.abort();s.selection++;s.composer=null;this.state=null}}
 open(selected,context=null){
  window.NestHomeUsage?.event("album_open");
  const day=context?.day||this.j.day;if(!day||!this.j.child||!this.j.active||this.j.loadingDay)return;
  this.close();const dialog=this.j.dialog,initial=context?context.mediaData:this.j.mediaData;
  const s={rev:this.j.rev,student:this.j.child.id,attendance:day.attendance_id,date:day.attendance_date,day,items:[],selectedId:selected?.id!=null?String(selected.id):null,index:-1,total:Number(initial?.total_media)||0,next:1,seenPages:new Set(),busy:false,abort:new AbortController(),selection:0,detail:null,composer:null,mode:"grid",selecting:false,selected:new Set(),batchBusy:false,originStep:this.j.step,originStops:this.j.stops.slice(),navAction:null,context};
  mergeMedia(s.items,initial?.media);this.state=s;
  
  dialog.className="nh-album";dialog.setAttribute("aria-label","Photos and videos from "+displayDate(s.date));dialog.replaceChildren();
  const head=el("header","na-head"),title=el("div","na-head-title");title.append(el("h2","","Photos & videos"),el("p","na-date",displayDate(s.date)));head.append(title);
  s.gallery=el("div","na-gallery");
  const toolbar=el("div","na-gallery-toolbar");s.gridCount=el("span","na-grid-count");
  s.selectMode=button("nh-pill na-select-mode","Select",()=>this.toggleSelection(s));
  s.selectAll=button("nh-pill na-select-all","Select all",()=>this.selectAll(s));s.selectAll.hidden=true;
  toolbar.append(s.gridCount,s.selectAll,s.selectMode);
  const scroll=el("div","na-grid-scroll");s.grid=el("div","na-grid");s.grid.setAttribute("aria-label","Today's photos and videos");scroll.append(s.grid);
  s.progress=el("div","na-progress");s.progress.setAttribute("role","status");
  s.gridInfo=el("div","na-grid-info");s.gridInfo.setAttribute("role","status");
  s.batchFooter=el("div","na-batch-footer");s.batchNote=el("span","na-batch-note");s.batch=button("nh-pill nh-primary","Download selected",()=>this.downloadSelected(s));s.batchFooter.append(s.batchNote,s.batch);s.batchFooter.hidden=true;
  s.gallery.append(toolbar,scroll,s.progress,s.gridInfo);
  s.main=el("div","na-main na-detail");s.main.hidden=true;
  s.viewer=el("div","na-viewer");s.viewer.setAttribute("aria-live","polite");
  const controls=el("div","na-controls");s.prev=button("nh-pill na-arrow","‹",()=>this.advance(s,-1));s.prev.setAttribute("aria-label","Previous memory");
  s.nextButton=button("nh-pill na-arrow","›",()=>this.advance(s,1));s.nextButton.setAttribute("aria-label","Next memory");
  s.counter=el("span","na-count","Opening memories…");controls.append(s.prev,s.counter,s.nextButton);
  
  const actions=el("div","na-actions");
  s.download=button("nh-pill na-download","Download",()=>this.download(s));s.download.disabled=true;
  s.post=button("nh-pill nh-primary na-post","Create social post",()=>this.openComposer(s));s.post.disabled=true;
  actions.append(s.download,s.post);s.detailActions=actions;
  s.actionInfo=el("div","na-action-info");s.actionInfo.setAttribute("role","status");
  s.main.append(s.viewer,controls,s.actionInfo);this.makeNavigation(s);dialog.append(head,s.gallery,s.main,s.nav);
  if(!dialog.open)dialog.showModal();this.j.updateMotion();
  s.viewer.addEventListener("pointerdown",e=>{if(!e.isPrimary||s.composer)return;if(e.target.tagName==="VIDEO"&&e.clientY>e.target.getBoundingClientRect().bottom-60)return;s.drag={x:e.clientX,y:e.clientY}});
  s.viewer.addEventListener("pointerup",e=>{if(!s.drag)return;const d=s.drag;s.drag=null;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))this.advance(s,dx<0?1:-1)});
  s.viewer.addEventListener("pointercancel",()=>s.drag=null);
  this.refreshGrid(s);
  this.loadPages(s);
 }
 makeNavigation(s){
  const nav=el("nav","nh-chapter-nav na-context-nav");nav.setAttribute("aria-label","Story and album navigation");s.nav=nav;
  const line=el("div","nh-nav-line na-context-line"),name=s.context?.originLabel||this.j.chapterTitle(s.originStops[s.originStep]),origin=button("nh-nav-origin","← "+name,()=>this.returnToOrigin(s));
  origin.title="Back to "+name;origin.setAttribute("aria-label","Back to "+name);
  s.navLabel=el("span","nh-nav-name na-context-current","Photos & videos");s.navLabel.setAttribute("aria-live","polite");line.append(origin,s.navLabel);
  const row=el("div","na-context-row");s.navDots=this.j.makeChapterDots(s.originStops,s.originStep,i=>this.returnToStory(s,i));
  s.navAlbum=button("nh-nav-action na-route-link","Album",()=>{if(s.composer)this.closeComposer(s);this.showGrid(s)});s.navAlbum.setAttribute("aria-label","Back to album");
  s.navPhoto=button("nh-nav-action na-route-link","Photo",()=>this.closeComposer(s));s.navPhoto.setAttribute("aria-label","Back to photograph");
  row.append(s.navDots,s.navAlbum,s.navPhoto);
  s.navActions=el("div","na-context-actions");nav.append(line,row,s.navActions)
 }
 updateNavigation(s){
  if(!s.nav||!this.current(s))return;
  const composing=!!s.composer,detail=s.mode==="detail",m=s.items[s.index];
  const title=composing?"Create post":detail?(isVideo(m)?"Video ":"Photo ")+(s.index+1)+" of "+Math.max(s.total,s.items.length):"Photos & videos";
  s.navLabel.textContent=title;s.navAlbum.hidden=!detail;s.navPhoto.hidden=!composing;
  const action=composing?s.composer.footer:detail?s.detailActions:s.selecting?s.batchFooter:null;
  if(s.navAction!==action){s.navAction=action;s.navActions.replaceChildren(...(action?[action]:[]))}
  s.navActions.hidden=!action;this.j.centerChapterDot(s.navDots,s.originStep)
 }
 returnToOrigin(s){if(!this.current(s))return;if(s.context?.onReturn){const back=s.context.onReturn;this.close();back()}else this.returnToStory(s,s.originStep)}
 returnToStory(s,index){
  if(!this.current(s)||index<0||index>=s.originStops.length)return;
  const shouldJump=index!==s.originStep;
  this.close();this.j.dialog.close();
  if(shouldJump&&this.j.active&&this.j.stops[index]){this.j.step=index;this.j.render(true);this.j.nav.querySelectorAll(".nh-chapter-dot")[index]?.focus({preventScroll:true})}
 }
 refreshGrid(s){
  if(!this.current(s))return;
  const children=Array.from(s.grid.children);
  s.items.forEach((m,i)=>{
   const id=String(m.id);let b=children[i];
   if(!b||b.dataset.mediaId!==id){
    b=button("na-tile","",()=>this.tileTap(s,i));b.dataset.mediaId=id;
    if(isVideo(m))b.append(el("span","na-video-badge","▶"));
    b.append(el("span","na-tile-check","✓"));
    b.setAttribute("aria-label",(isVideo(m)?"Video ":"Photo ")+(i+1));
    if(children[i])children[i].replaceWith(b);else s.grid.append(b)
   }
   const url=safeURL(m.thumbnail_url);let img=b.querySelector("img");
   if(url&&!img){img=el("img");img.alt="";img.loading="lazy";img.draggable=false;img.referrerPolicy="no-referrer";img.onerror=()=>{img.hidden=true;b.classList.add("na-no-thumb")};b.append(img)}
   if(img&&url&&img.getAttribute("src")!==url){img.src=url;img.hidden=false;b.classList.remove("na-no-thumb")}
   if(!img)b.classList.add("na-no-thumb");
   const checked=s.selected.has(id);b.classList.toggle("na-checked",checked);b.classList.toggle("na-highlight",!s.selecting&&id===s.selectedId);
   if(s.selecting)b.setAttribute("aria-pressed",String(checked));else b.removeAttribute("aria-pressed");
   b.disabled=s.batchBusy;
  });
  this.updateSelection(s);this.updateControls(s)
 }
 updateSelection(s){
  const n=s.selected.size,loaded=s.items.length;
  s.gridCount.textContent=s.selecting?n+" selected":Math.max(s.total,loaded)+" "+(Math.max(s.total,loaded)===1?"memory":"memories");
  s.selectMode.textContent=s.selecting?"Cancel":"Select";s.selectMode.disabled=s.batchBusy||!loaded;
  s.selectAll.hidden=!s.selecting;s.selectAll.disabled=s.batchBusy||s.next!=null||!loaded;
  s.selectAll.textContent=n===loaded&&loaded?"Deselect all":"Select all";
  s.grid.classList.toggle("na-selecting",s.selecting);
  s.batchFooter.hidden=!s.selecting;
  s.batch.disabled=!n||s.batchBusy;s.batch.textContent=s.batchBusy?"Preparing…":"Download"+(n?" ("+n+")":" selected");
  s.batchNote.textContent=n>1?"Original files in one ZIP file.":n===1?"Original file.":"Tap the photos or videos to save.";
 }
 toggleSelection(s){
  if(!this.current(s)||s.mode!=="grid"||s.batchBusy)return;
  s.selecting=!s.selecting;s.selected.clear();s.gridInfo.replaceChildren();this.refreshGrid(s)
 }
 selectAll(s){
  if(!this.current(s)||!s.selecting||s.batchBusy||s.next!=null)return;
  if(s.selected.size===s.items.length)s.selected.clear();else s.selected=new Set(s.items.map(m=>String(m.id)));
  s.gridInfo.replaceChildren();this.refreshGrid(s)
 }
 tileTap(s,i){
  if(!this.current(s)||s.mode!=="grid"||s.batchBusy||!s.items[i])return;
  if(s.selecting){const id=String(s.items[i].id);if(s.selected.has(id))s.selected.delete(id);else s.selected.add(id);s.gridInfo.replaceChildren();this.refreshGrid(s)}
  else this.select(s,i)
 }
 showGrid(s){
  if(!this.current(s)||s.composer)return;
  s.selection++;s.detail=null;s.index=-1;s.mode="grid";s.viewer.replaceChildren();s.actionInfo.replaceChildren();s.main.hidden=true;s.gallery.hidden=false;this.refreshGrid(s);
  const tile=Array.from(s.grid.children).find(b=>b.dataset.mediaId===s.selectedId);tile?.focus?.({preventScroll:true});
 }
 updateControls(s){
  s.prev.disabled=s.index<=0;s.nextButton.disabled=s.index<0||s.index>=s.items.length-1;
  s.counter.textContent=s.index>=0?(s.index+1)+" of "+Math.max(s.total,s.items.length):s.items.length?"Choose a memory":"No memories";this.updateNavigation(s);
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
    this.refreshGrid(s);
   }
   if(this.current(s)){s.progress.replaceChildren();if(!s.items.length)s.gridInfo.textContent="No photos or videos have been shared for this day.";this.updateSelection(s)}
  }catch(e){
   if(!this.current(s))return;if(e.status===401){this.j.onSignOut();return}
   s.progress.replaceChildren(el("span","","Couldn't load all memories."),button("nh-pill na-retry","Retry",()=>this.loadPages(s)));
  }finally{s.busy=false}
 }
 advance(s,dir){if(!this.current(s)||s.composer||s.mode!=="detail")return;const i=s.index+dir;if(i>=0&&i<s.items.length)this.select(s,i)}
 onKey(e){const s=this.state;if(!s||!this.current(s)||s.composer||s.mode!=="detail"||e.target?.tagName==="VIDEO")return;if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();this.advance(s,e.key==="ArrowLeft"?-1:1)}}
 async select(s,i){
  window.NestHomeUsage?.event("media_view_requested");
  if(!this.current(s)||s.composer||s.batchBusy||i<0||i>=s.items.length)return;
  s.mode="detail";s.gallery.hidden=true;s.main.hidden=false;
  const m=s.items[i],seq=++s.selection;s.index=i;s.selectedId=String(m.id);s.detail=null;s.download.disabled=true;s.post.disabled=true;s.post.hidden=isVideo(m);s.actionInfo.replaceChildren();
  s.viewer.replaceChildren(el("p","","Opening "+(isVideo(m)?"video":"photo")+"…"));
  this.updateControls(s);
  try{
   const reply=await this.j.get("/child_media_view",{student_id:s.student,media_id:m.id});
   if(!this.current(s)||seq!==s.selection)return;
   const media=reply.media;if(!media||String(media.id)!==String(m.id)||!safeURL(media.media_url))throw Error("Media unavailable");
   s.detail={media:{...m,...media},url:safeURL(media.media_url),until:Date.now()+Math.min(8*60,Math.max(30,Number(reply.expires_in||900)-30))*1000};
   const video=isVideo(s.detail.media),v=el(video?"video":"img","na-full-media");
   v.referrerPolicy="no-referrer";v.draggable=false;if(video){v.controls=true;v.playsInline=true;v.preload="metadata"}else{v.crossOrigin="anonymous";v.alt="A memory from "+displayDate(s.date)}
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
  window.NestHomeUsage?.event("download_requested");
  if(!this.current(s)||!s.detail||s.download.disabled)return;
  const seq=s.selection;s.download.disabled=true;s.actionInfo.textContent="Preparing download…";let detail;
  try{
   detail=await this.freshDetail(s,seq);if(!this.current(s)||seq!==s.selection)return;
   // Avoid buffering a very large video in mobile browser memory.
   if(isVideo(detail.media)&&Number(detail.media.file_size)>64*1024*1024)throw Error("Large video");
   const r=await fetch(detail.url,{mode:"cors",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal:s.abort.signal});
   if(!r.ok)throw Error("Download unavailable");const blob=await r.blob();
   if(!this.current(s)||seq!==s.selection)return;
   downloadBlob(blob,filename(detail.media,s.date));s.actionInfo.textContent="Download requested.";
  }catch(e){
   if(!this.current(s)||seq!==s.selection)return;if(e.status===401){this.j.onSignOut();return}
   if(detail)s.actionInfo.replaceChildren(el("span","","Use your browser’s save option: "),this.originalLink(detail,"Open original"));else s.actionInfo.textContent="Couldn’t prepare the download. Please try again."
  }finally{if(this.current(s)&&seq===s.selection)s.download.disabled=false}
 }
 async downloadSelected(s){
  window.NestHomeUsage?.event("bulk_download_requested");
  if(!this.current(s)||!s.selecting||s.batchBusy||!s.selected.size)return;
  const chosen=s.items.filter(m=>s.selected.has(String(m.id))),files=[],failed=[];let total=0;
  s.batchBusy=true;s.gridInfo.replaceChildren();this.refreshGrid(s);
  try{
   for(let i=0;i<chosen.length;i++){
    if(!this.current(s))return;
    const m=chosen[i];let detail;
    s.gridInfo.textContent="Preparing "+(i+1)+" of "+chosen.length+"…";
    try{
     const r=await this.j.get("/child_media_view",{student_id:s.student,media_id:m.id});
     if(!this.current(s))return;
     if(String(r.media?.id)!==String(m.id)||!safeURL(r.media?.media_url))throw Error("Unavailable");
     detail={media:{...m,...r.media},url:safeURL(r.media.media_url)};
     const expected=Number(detail.media.file_size)||0;
     if(expected>ZIP_LIMIT-total||isVideo(detail.media)&&expected>64*1024*1024)throw Error("Too large");
     const response=await fetch(detail.url,{mode:"cors",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal:s.abort.signal});
     if(!response.ok)throw Error("Unavailable");
     const advertised=Number(response.headers?.get("content-length"))||0;
     if(advertised>ZIP_LIMIT-total)throw Error("Too large");
     const blob=await response.blob();if(!this.current(s))return;
     if(blob.size>ZIP_LIMIT-total)throw Error("Too large");
     files.push({blob,name:filename(detail.media,s.date)});total+=blob.size;
    }catch(e){
     if(!this.current(s))return;if(e.status===401){this.j.onSignOut();return}failed.push({m,detail})
    }
   }
   if(!this.current(s))return;
   if(files.length){s.gridInfo.textContent="Preparing your download…";
    const isSingle=files.length===1,blob=isSingle?files[0].blob:await zipOriginals(files);
    if(!this.current(s))return;
    downloadBlob(blob,isSingle?files[0].name:"Little-Nest-"+String(s.date).slice(0,10)+"-memories.zip")
   }
   s.gridInfo.replaceChildren(el("p","",files.length?(files.length+" of "+chosen.length+" files prepared for download." ):"No files could be bundled."));
   if(failed.length){s.gridInfo.append(el("p","","Save these separately using your browser:"));
    failed.forEach(({m,detail})=>{if(detail)s.gridInfo.append(this.originalLink(detail,(isVideo(m)?"Open video ":"Open photo ")+(s.items.indexOf(m)+1)));else s.gridInfo.append(el("span","","Memory "+(s.items.indexOf(m)+1)+" unavailable — try again."))});
   }
  }catch(e){if(this.current(s))s.gridInfo.textContent="Couldn't prepare the download. Please try again."}
  finally{if(this.current(s)){s.batchBusy=false;this.refreshGrid(s)}}
 }
 async openComposer(s){
  window.NestHomeUsage?.event("social_post_open");
  if(!this.current(s)||!s.detail||isVideo(s.detail.media)||s.composer)return;
  const seq=s.selection,dialog=this.j.dialog,view=el("div","na-composer"),head=el("header","na-compose-head");
  const title=el("h2","","Create social post");head.append(title);
  const body=el("div","na-compose-body"),preview=el("div","na-post-preview"),status=el("p","na-compose-status","Preparing your picture…");preview.append(status);
  const formats=el("div","na-format");formats.setAttribute("aria-label","Post format");
  const fb=button("nh-pill","Facebook",()=>chooseFormat("facebook")),tt=button("nh-pill","TikTok",()=>chooseFormat("tiktok"));formats.append(fb,tt);body.append(formats,preview);
  const captionLabel=el("label","na-caption-label","Caption"),caption=el("textarea","na-caption");caption.maxLength=140;caption.rows=2;caption.value=captionFor(s.day);captionLabel.append(caption);
  const permission=el("label","na-permission"),check=el("input");check.type="checkbox";permission.append(check,el("span","","I have permission to share everyone shown in this photograph."));
  const footer=el("div","na-actions"),save=button("nh-pill na-download","Download post",()=>{if(s.composer===c&&c.file&&check.checked)downloadBlob(c.file,c.file.name)}),share=button("nh-pill nh-primary na-share","Share post",()=>this.sharePost(s,c));
  save.disabled=share.disabled=true;share.hidden=true;footer.append(save,share);
  const feedback=el("p","na-compose-feedback");feedback.setAttribute("role","status");
  body.append(captionLabel,permission,feedback);view.append(head,body);
  const c={view,footer,caption,check,save,share,feedback,preview,canvas:el("canvas","na-post-canvas"),photo:null,logo:null,file:null,revision:0,seq,format:"facebook"};s.composer=c;s.main.hidden=true;dialog.querySelector(".na-head").hidden=true;dialog.append(view);this.updateNavigation(s);
  const live=()=>this.current(s)&&s.composer===c&&seq===s.selection;
  const chooseFormat=format=>{if(!live())return;c.format=format;fb.setAttribute("aria-pressed",String(format==="facebook"));tt.setAttribute("aria-pressed",String(format==="tiktok"));if(c.photo&&c.logo)this.renderPost(s,c)};
  chooseFormat("facebook");
  check.onchange=()=>this.composerButtons(c);caption.oninput=()=>{if(c.photo&&c.logo)this.renderPost(s,c)};
  try{
   const detail=await this.freshDetail(s,seq);const res=await fetch(detail.url,{mode:"cors",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal:s.abort.signal});if(!res.ok)throw Error("Photo unavailable");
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
   drawPost(c.canvas,c.photo,c.logo,c.caption.value.slice(0,140),c.format);
   c.canvas.toBlob(blob=>{
    if(!this.current(s)||s.composer!==c||c.revision!==version)return;
    if(!blob){c.feedback.textContent="Couldn't create the image. Please try again.";return}
    c.file=new File([blob],c.format==="tiktok"?"Little-Nest-TikTok-post.jpg":"Little-Nest-Facebook-post.jpg",{type:"image/jpeg"});c.feedback.textContent="";this.composerButtons(c);
    c.feedback.textContent="Save and upload to "+(c.format==="tiktok"?"TikTok":"Facebook")+(c.share.hidden?".":" or use your phone’s share menu.");
   },"image/jpeg",.92)
  }catch(e){c.feedback.textContent="Couldn't create the image. Please try again."}
 }
 async sharePost(s,c){
  window.NestHomeUsage?.event("share_requested");
  if(!this.current(s)||s.composer!==c||!c.file||!c.check.checked||c.share.disabled)return;
  try{await navigator.share({files:[c.file]});if(this.current(s)&&s.composer===c)c.feedback.textContent="Share sheet closed."}
  catch(e){if(this.current(s)&&s.composer===c&&e.name!=="AbortError")c.feedback.textContent="Sharing wasn't completed. You can download the post instead."}
 }
 closeComposer(s){if(!this.current(s)||!s.composer)return;const c=s.composer;s.composer=null;c.view.remove();s.main.hidden=false;this.j.dialog.querySelector(".na-head").hidden=false;this.updateNavigation(s)}
 onCancel(e){const s=this.state;if(s&&this.current(s)){if(s.composer){e.preventDefault();this.closeComposer(s)}else if(s.mode==="detail"){e.preventDefault();this.showGrid(s)}else if(s.selecting&&!s.batchBusy){e.preventDefault();this.toggleSelection(s)}else if(s.context?.onReturn&&!s.batchBusy){e.preventDefault();this.returnToOrigin(s)}}}
}
window.NestHomeAlbum=NestHomeAlbum;
window.NestHomeAlbumUtils={mergeMedia,captionFor,filename,drawPost,zipOriginals};
})();

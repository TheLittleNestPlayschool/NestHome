(() => {
"use strict";
const key="BOoIj4tOZSkzstSPXBbr6tq2PlfojCrXWgmYedSR3thRhGIKO5yEaoeSXw7Rr5xwSZHUtoEFjUBBisz7v1pFA0o";
async function registration(){if(!("serviceWorker" in navigator)||!("PushManager" in window))return null;return navigator.serviceWorker.getRegistration("./")}
async function current(){const reg=await registration();return reg?reg.pushManager.getSubscription():null}
async function enable(request){
 const permission=await Notification.requestPermission();if(permission!=="granted")throw new Error("Notification permission was not granted. Check your device settings.");
 const reg=await registration();if(!reg||!reg.active)throw new Error("Refresh NestHome and try again.");
 let sub=await reg.pushManager.getSubscription();const fresh=!sub;
 if(!sub){const raw=atob(key.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-key.length%4)%4));sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,c=>c.charCodeAt(0))})}
 const data=sub.toJSON();try{await request("/nesthome_push_subscribe",{method:"POST",body:{endpoint:data.endpoint,p256dh:data.keys.p256dh,auth_key:data.keys.auth,device_type:/iPhone|iPad/i.test(navigator.userAgent)?"ios":/Android/i.test(navigator.userAgent)?"android":"desktop",user_agent:navigator.userAgent}})}catch(e){if(fresh)await sub.unsubscribe().catch(()=>{});throw e}
}
async function disable(request){const sub=await current();if(!sub)return;let failure;try{await request("/nesthome_push_unsubscribe",{method:"POST",body:{endpoint:sub.endpoint}})}catch(e){failure=e}await sub.unsubscribe();if(failure)throw failure}
window.NestHomePush={current,enable,disable};
})();
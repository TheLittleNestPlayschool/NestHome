"use strict";
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("push",event=>{
 event.waitUntil(self.registration.showNotification("NestHome",{body:"A new update is waiting for you in NestHome.",icon:"./assets/nh_logo.webp",tag:"nesthome-update",data:{url:self.registration.scope}}));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});const target=new URL("./",self.registration.scope).href;const existing=windows.find(client=>{const u=new URL(client.url),t=new URL(target);return u.origin===t.origin&&(u.pathname===t.pathname||u.pathname===t.pathname+"index.html")});if(existing){await existing.focus();return}await self.clients.openWindow(target)})());
});
'use strict';const {contextBridge,ipcRenderer}=require('electron');const call=(name,data)=>ipcRenderer.invoke('desk-academy:'+name,data);
contextBridge.exposeInMainWorld('zthDesktop9',{loadStore:()=>call('load'),saveStore:data=>call('save',data),loadManager:()=>call('manager-load'),saveManager:data=>call('manager-save',data),getInfo:()=>call('info'),openPolicy:kind=>call('policy',kind),onCloseRequest:fn=>{if(typeof fn!=='function')throw Error('CALLBACK_REQUIRED');const listener=()=>fn();ipcRenderer.on('desk-academy:close-request',listener);void call('close-ready');return()=>ipcRenderer.removeListener('desk-academy:close-request',listener);},respondClose:allow=>call('close-response',allow===true)});

contextBridge.exposeInMainWorld('zthVision',{
 camera:request=>ipcRenderer.invoke('vision:camera',request===true),
 sample:()=>ipcRenderer.invoke('vision:sample'),
 detect:input=>ipcRenderer.invoke('vision:detect',input)
});

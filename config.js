const SYNC_URL = "";
async function service(data,keepalive=false){
 if(!SYNC_URL)throw Error("La collecte n’est pas encore activée.");
 const r=await fetch(SYNC_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(data),credentials:"omit",keepalive,signal:AbortSignal.timeout(35000)});
 if(!r.ok)throw Error("Service indisponible.");
 const v=await r.json();if(!v.ok)throw Error(v.error||"Envoi non confirmé.");return v
}
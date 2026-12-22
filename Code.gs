// À coller dans Extensions > Apps Script de la feuille privée.
// Exécuter preparerFeuilles une fois. Le mot de passe reste dans les propriétés du projet.
function preparerFeuilles(){
 const s=SpreadsheetApp.getActiveSpreadsheet(), p=PropertiesService.getScriptProperties();
 if(!s||!s.getSheetByName('Liste')||!s.getSheetByName('Élèves'))throw Error('Ouvrir le classeur 1848.');
 s.setSpreadsheetTimeZone('Asia/Beirut');
 const t=s.getSheetByName('Élèves');
 t.getRange('D2:D').setNumberFormat('0%');
 t.getRange('C2:C').setNumberFormat('dd/mm/yyyy hh:mm:ss');
 t.getRange('F2:L').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
 t.hideColumns(13,2);
 p.setProperty('SHEET',s.getId());
 if(!p.getProperty('SECRET')) p.setProperty('SECRET',Utilities.getUuid()+Utilities.getUuid());
 onOpen();
}
function onOpen(){SpreadsheetApp.getUi().createMenu('Suivi 1848').addItem('Définir le mot de passe','motDePasse').addToUi()}
function motDePasse(){
 SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput('<form onsubmit="event.preventDefault();google.script.run.withSuccessHandler(()=>google.script.host.close()).definir(this.elements[0].value)"><label>Nouveau mot de passe <input required type=password minlength=14 maxlength=128 autocomplete=new-password></label><p>14 caractères minimum. Utilisez un mot de passe unique.</p><button>Enregistrer</button></form>').setHeight(155),'Accès enseignant');
}
function definir(v){
 if(!SpreadsheetApp.getActiveSpreadsheet()||typeof v!=='string'||v.length<14||v.length>128)throw Error('Mot de passe refusé');
 const p=PropertiesService.getScriptProperties();p.setProperty('PASS',signature_(v,p));
}
function signature_(v,p){return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(v,p.getProperty('SECRET')))}
function norm_(v){return String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(' ').sort().join('')}
function proche_(a,b){
 if(a.length<7||Math.abs(a.length-b.length)>1)return false;
 if(a.length>b.length)return proche_(b,a);
 let i=0;while(i<a.length&&a[i]===b[i])i++;
 return a.slice(i+(a.length===b.length?1:0))===b.slice(i+1);
}
function trouver_(liste,c,n){
 const a=liste.filter(r=>norm_(r[0])===norm_(c)),k=norm_(n);
 let b=a.filter(r=>norm_(r[1])===k);
 if(!b.length)b=a.filter(r=>proche_(norm_(r[1]),k));
 return b.length===1?b[0]:null
}
function texte_(s){return /^[\s]*[=+\-@']/.test(s)?"'"+s:s}
function doGet(){return ContentService.createTextOutput('Service 1848')}
function doPost(e){
 let result;
 try{if(e.postData.length>90000)throw Error();result=traiter_(JSON.parse(e.postData.contents))}
 catch(err){result={error:'Envoi impossible. Réessayer.'}}
 return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
function traiter_(d){
 const p=PropertiesService.getScriptProperties(),admin=['lecture','corriger'].includes(d.action);
 if(admin){
  const cache=CacheService.getScriptCache(),count=Number(cache.get('echecs')||0);
  if(count>=8)return {error:'Trop de tentatives. Attendre cinq minutes.'};
  if(!p.getProperty('PASS')||typeof d.pass!=='string'||d.pass.length>128||signature_(d.pass,p)!==p.getProperty('PASS')){
   cache.put('echecs',String(count+1),300);return {error:'Accès refusé.'}
  }
 }else if(!['ouvrir','depot'].includes(d.action))return {error:'Action inconnue'};
 const s=SpreadsheetApp.openById(p.getProperty('SHEET')),t=s.getSheetByName('Élèves');
 const liste=s.getSheetByName('Liste').getDataRange().getDisplayValues().slice(1).filter(r=>r[0]&&r[1]).map(r=>[r[0],[r[1],r[2]].filter(Boolean).join(' ')]);
 if(d.action==='lecture'){
  const a=t.getDataRange().getValues().slice(1);
  return {ok:true,rows:liste.map(r=>{let v=a.filter(x=>x[0]===r[0]&&x[1]===r[1]).map(x=>x.slice(0,12));return v.length?v:[r]})}
 }
 if(typeof d.name!=='string'||d.name.length>120||typeof d.classe!=='string')throw Error();
 const who=trouver_(liste,d.classe,d.name);
 if(!who)return {error:'Vérifie la classe, le nom et le prénom.'};
 if(d.action==='ouvrir')return {ok:true};
 const lock=LockService.getScriptLock();lock.waitLock(15000);
 try{
  const data=t.getDataRange().getValues();
  if(admin){
   let i=data.findIndex((r,j)=>j&&r[0]===who[0]&&r[1]===who[1]&&new Date(r[2]).getTime()===Date.parse(d.date));
   if(i<1||typeof d.comment!=='string'||d.comment.length>5000)return {error:'Actualiser avant de corriger.'};
   t.getRange(i+1,12).setValue(texte_(d.comment));return {ok:true}
  }
  if(!/^[a-f0-9-]{36}$/.test(d.session)||!Number.isSafeInteger(d.rev)||d.rev<=0||!Array.isArray(d.notes)||d.notes.length!==5||!d.notes.every(x=>typeof x==='string'&&x.length<=4000)||typeof d.q!=='string'||!/^[-ABCD]{10}$/.test(d.q))throw Error();
  let i=data.findIndex((r,j)=>j&&r[0]===who[0]&&r[1]===who[1]&&r[13]===d.session);
  if(i>0&&Number(data[i][12])>=d.rev)return {ok:true};
  const done=d.valid===true&&!d.q.includes('-'),score=done?[...d.q].filter((x,k)=>x==='BCADBCADBC'[k]).length:'';
  const progress=(d.notes.filter(x=>x.trim()).length+Number(done))/6;
  const row=[...who,new Date(),progress,score,...d.notes.map(texte_),texte_(d.q),i>0?texte_(String(data[i][11])):'',d.rev,d.session];
  t.getRange(i>0?i+1:data.length+1,1,1,14).setValues([row]);return {ok:true}
 }finally{SpreadsheetApp.flush();lock.releaseLock()}
}
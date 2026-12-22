(()=>{
const modal=document.createElement('dialog');
modal.style.cssText='width:min(400px,90vw);border:0;border-radius:16px;padding:26px;color:#16334b';
modal.innerHTML='<form><strong>Histoire · 1848</strong><h2>Commencer la capsule</h2><label>Classe <select name="classe"><option>2AS I</option></select></label><p><label>Nom et prénom<input name="eleve" autocomplete="off" style="display:block;width:100%;padding:10px;font:inherit" required minlength="3" maxlength="120"></label></p><p>Les notes et le QCM seront transmis à ton enseignant. Sur un appareil partagé, termine ta session avant de partir.</p><button class="button">Commencer</button><p role="alert"></p></form>';
document.body.append(modal);modal.oncancel=e=>e.preventDefault();modal.showModal();
const f=modal.querySelector('form'),info=f.querySelector('[role=alert]'),go=f.querySelector('button');
let a,key,busy=false,local=true;
function save(){try{localStorage.setItem(key,JSON.stringify(a));local=true}catch{local=false}}
async function send(leave=false){
 if(!a||!a.pending||busy&&!leave)return;
 busy=true;const rev=a.rev;
 try{await service(a,leave);if(a.rev===rev){a.pending=false;save();storageStatus.textContent='Envoi confirmé à '+new Date().toLocaleTimeString('fr-FR')}}
 catch{storageStatus.textContent=local?'Envoi en attente. Reviens sur cette page avec le même navigateur pour synchroniser.':'Sauvegarde impossible. Télécharge tes notes.'}
 finally{busy=false}
}
function change(valid){
 a.q=quizQuestions.map(q=>q.querySelector('input:checked')?.value||'-').join('');
 a.valid=valid;a.notes=noteFields.map(x=>x.value);a.rev++;a.pending=true;save();
 storageStatus.textContent=local?'Travail enregistré sur cet appareil. Envoi en attente.':'Stockage local indisponible. Garde la page ouverte.';
}
f.onsubmit=async e=>{
 e.preventDefault();go.disabled=true;info.textContent='Vérification…';
 const name=f.elements.eleve.value.trim(),classe=f.elements.classe.value;
 key='hist1848-v1:'+classe+':'+name.toLowerCase().replace(/ +/g,' ');
 try{
 let old;try{old=JSON.parse(localStorage.getItem(key))}catch{}
 if(!old||navigator.onLine)await service({action:'ouvrir',name,classe});
 a=old||{action:'depot',name,classe,session:crypto.randomUUID(),rev:0,notes:['','','','',''],q:'----------',valid:false};
 noteFields.forEach((x,i)=>{x.maxLength=4000;x.value=a.notes[i];x.addEventListener('input',()=>change(a.valid))});
 quizForm.reset();quizQuestions.forEach((q,i)=>{let x=q.querySelector('input[value="'+a.q[i]+'"]');if(x)x.checked=true});
 if(a.valid)quizForm.requestSubmit();
 quizForm.addEventListener('change',()=>change(false));quizForm.addEventListener('reset',()=>setTimeout(()=>change(false),0));
 quizForm.addEventListener('submit',()=>{change(true);send()});
 modal.close();change(a.valid);send();setInterval(()=>send(),45000);
 addEventListener('online',()=>send());addEventListener('pagehide',()=>send(true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)send(true)});
 const close=document.createElement('button');close.className='button';close.textContent='Terminer ma session';
 storageStatus.after(close);close.onclick=async()=>{await send();if(a.pending){alert('Envoi en attente. Réessaie dans quelques instants.');return}
 if(confirm('Effacer tes réponses de cet appareil ? Les réponses envoyées resteront chez ton enseignant.')){localStorage.removeItem(key);location.reload()}}
 }catch(err){info.textContent=err instanceof TypeError?'Connexion impossible. Vérifie Internet.':err.message;go.disabled=false}
}
})();
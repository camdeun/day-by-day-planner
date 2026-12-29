(function(){
 'use strict';
 const a=window.PlannerAccount, form=document.getElementById('accountForm'), error=document.getElementById('accountError'), submit=document.getElementById('accountSubmit'), pw=form.elements.password, confirm=form.elements.confirmPassword;
 let existing=false,busy=false;
 const showError=message=>{error.hidden=false;error.textContent=message};
 function configure(){
  if(a.current()){location.replace('index.html');return false}
  try{existing=!!a.read()}catch{showError('The saved account or browser storage is unavailable. Check your browser settings.');submit.disabled=true;return false}
  document.getElementById('accountTitle').textContent=existing?'Welcome back':'Create your planner';
  document.getElementById('accountIntro').textContent=existing?'Sign in with the username and password you first chose.':'Choose the username and password you’ll use every time you open your planner.';
  document.getElementById('accountConfirmGroup').hidden=existing;
  confirm.disabled=existing;confirm.required=!existing;pw.minLength=existing?1:8;pw.autocomplete=existing?'current-password':'new-password';pw.placeholder=existing?'Your password':'At least 8 characters';
  submit.textContent=existing?'Sign in':'Create planner';
  return true;
 }
 if(!configure())return;
 const showPassword=document.getElementById("showPassword");
 function syncPasswordVisibility(){
  pw.type=confirm.type=showPassword.checked?"text":"password";
 }
 showPassword.addEventListener("change",syncPasswordVisibility);
 syncPasswordVisibility();
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;busy=true;error.hidden=true;submit.disabled=true;submit.textContent=existing?'Signing in…':'Creating planner…';
  try{
   if(existing)await a.signIn(form.elements.username.value,pw.value);
   else await a.create(form.elements.username.value,pw.value,confirm.value);
   form.reset();syncPasswordVisibility();location.replace('index.html');
  }catch(err){pw.value='';confirm.value='';configure();showError(err.message||'Unable to access your local planner.');}
  finally{busy=false;submit.disabled=false;submit.textContent=existing?'Sign in':'Create planner';}
 });
 window.addEventListener('storage',e=>{if(!busy&&(e.key==='day-by-day-local-account-v1'||e.key===null))configure()});
})();

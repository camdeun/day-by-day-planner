(function(){
 'use strict';
 const ACCOUNT='day-by-day-local-account-v1';
 const SESSION='day-by-day-local-session-v1';
 const ITERATIONS=600000;
 const encoder=new TextEncoder();
 const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 const bytes=value=>Uint8Array.from(value.match(/../g),v=>parseInt(v,16));
 function read(){
  const raw=localStorage.getItem(ACCOUNT);
  if(raw===null)return null;
  const value=JSON.parse(raw);
  if(!value||typeof value.username!=='string'||!value.username.trim()||!(/^[a-f0-9]{32}$/).test(value.id)||!(/^[a-f0-9]{32}$/).test(value.salt)||!(/^[a-f0-9]{64}$/).test(value.verifier)||value.iterations!==ITERATIONS)throw new Error('The saved local account is unavailable.');
  return value;
 }
 function current(){
  try{const account=read();return account&&sessionStorage.getItem(SESSION)===account.id?account:null}catch{return null}
 }
 function requireCrypto(){
  if(!window.crypto?.subtle)throw new Error('Open the planner over HTTPS or using VS Code Live Server on localhost to enable password verification.');
 }
 async function derive(password,salt){
  requireCrypto();
  const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  const result=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(salt),iterations:ITERATIONS},key,256);
  return hex(new Uint8Array(result));
 }
 function equal(a,b){
  let diff=a.length^b.length;
  for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
 }
 async function create(username,password,confirmPassword){
  username=username.trim();
  if(!username||username.length>40)throw new Error('Enter a username between 1 and 40 characters.');
  if(password.length<8||password.length>128)throw new Error('Choose a password with 8–128 characters.');
  if(password!==confirmPassword)throw new Error('Your passwords do not match.');
  if(read())throw new Error('An account is already set up in this browser. Sign in instead.');
  requireCrypto();
  const salt=hex(crypto.getRandomValues(new Uint8Array(16)));
  const id=hex(crypto.getRandomValues(new Uint8Array(16)));
  const verifier=await derive(password,salt);
  if(read())throw new Error('An account has already been created in this browser. Sign in instead.');
  const account={id,username,salt,verifier,iterations:ITERATIONS};
  localStorage.setItem(ACCOUNT,JSON.stringify(account));
  sessionStorage.setItem(SESSION,id);
 }
 async function signIn(username,password){
  const account=read();
  if(!account)throw new Error('Set up your local planner account first.');
  const verifier=await derive(password,account.salt);
  if(username.trim()!==account.username||!equal(verifier,account.verifier))throw new Error('Incorrect username or password.');
  sessionStorage.setItem(SESSION,account.id);
 }
 function signOut(){
  sessionStorage.removeItem(SESSION);
  location.replace('login.html');
 }
 const account=current();
 window.PlannerAccount=Object.freeze({read,current,create,signIn,signOut,username:account?.username||'',authorized:!!account});
 const isLogin=location.pathname.endsWith('/login.html');
 function gate(){
  if(!current()){
   document.documentElement.dataset.accountLocked='true';
   location.replace('login.html');
  }
 }
 if(!isLogin){
  gate();
  window.addEventListener('pageshow',gate);
  window.addEventListener('storage',e=>{if(e.key===ACCOUNT||e.key===null)gate()});
  document.addEventListener('DOMContentLoaded',()=>{
   if(!current())return;
   document.querySelectorAll('[data-account-name]').forEach(e=>e.textContent=account.username);
   document.querySelectorAll('[data-account-initial]').forEach(e=>e.textContent=Array.from(account.username)[0].toLocaleUpperCase());
   document.querySelectorAll('[data-account-logout]').forEach(e=>e.addEventListener('click',signOut));
  });
 }
})();

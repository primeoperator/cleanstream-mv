import {supabase,$,setMessage,pageShell,getQuery,siteUrl} from "./app.js";
pageShell();const registering=location.pathname.includes("/register") || location.pathname.endsWith("register.html");
$("formTitle").textContent=registering?"Создать аккаунт":"Войти в аккаунт";
$("formSub").textContent=registering?"Один аккаунт для зрителя и стримера.":"Продолжи просмотр чистых эфиров.";
$("submitBtn").textContent=registering?"Создать аккаунт":"Войти";
$("switchLink").href=registering?siteUrl("login/"):siteUrl("register/");
$("switchLink").textContent=registering?"Уже есть аккаунт":"Создать аккаунт";
$("password").autocomplete=registering?"new-password":"current-password";
$("authForm").addEventListener("submit",async e=>{
 e.preventDefault();const btn=$("submitBtn"),email=$("email").value.trim(),password=$("password").value;
 if(password.length<8){setMessage($("authMessage"),"Пароль должен содержать не менее 8 символов.","error");return;}
 btn.disabled=true;btn.textContent="Подождите…";
 try{
  if(registering){
   const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:new URL(siteUrl("profile/"),location.origin).href}});
   if(error)throw error;
   if(data.session)location.href=siteUrl("profile/");
   else setMessage($("authMessage"),"Аккаунт создан. Подтверди email по ссылке из письма, затем войди.","success");
  }else{
   const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;
   const next=getQuery("next");location.href=next&&next.startsWith("/")?next:siteUrl("profile/");
  }
 }catch(err){let m=err.message||"Неизвестная ошибка";if(m.toLowerCase().includes("invalid login"))m="Неверный email или пароль.";if(m.toLowerCase().includes("email not confirmed"))m="Сначала подтверди email по ссылке из письма.";setMessage($("authMessage"),m,"error");}
 finally{btn.disabled=false;btn.textContent=registering?"Создать аккаунт":"Войти";}
});

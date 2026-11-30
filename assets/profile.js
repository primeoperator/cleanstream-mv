import {supabase,$,setMessage,requireUser,uploadAvatar,signOut,initials,pageShell,siteUrl} from "./app.js";
pageShell();
let ctx=null;
try{ctx=await requireUser();}catch(err){setMessage($("profileMessage"),`Не удалось загрузить профиль: ${err.message||err}`,"error");}
if(ctx){
 const {user}=ctx;let profile=ctx.profile;const msg=$("profileMessage");
 function render(){ $("profileEmail").textContent=user.email||"";$("displayName").value=profile.display_name||"";$("accountType").value=profile.account_type||"viewer";$("profileHeading").textContent=profile.display_name||"Мой профиль";$("avatarView").innerHTML=profile.avatar_url?`<img src="${profile.avatar_url}" alt="">`:initials(profile.display_name||user.email||"CS");}
 render();
 $("profileForm").addEventListener("submit",async e=>{e.preventDefault();const btn=$("saveProfile");btn.disabled=true;setMessage(msg,"Сохраняем профиль…");
  try{const display_name=$("displayName").value.trim(),account_type=$("accountType").value;if(!display_name)throw new Error("Укажи отображаемое имя.");if(!["viewer","streamer"].includes(account_type))throw new Error("Некорректный тип аккаунта.");
   let avatar_url=profile.avatar_url;const file=$("avatarFile").files[0];if(file)avatar_url=await uploadAvatar(user,file);
   const {data,error}=await supabase.from("profiles").update({display_name,account_type,avatar_url,updated_at:new Date().toISOString()}).eq("id",user.id).select().single();if(error)throw error;profile=data;render();$("avatarFile").value="";setMessage(msg,"Профиль сохранён.","success");
  }catch(err){setMessage(msg,err.message,"error");}finally{btn.disabled=false;}
 });
 $("avatarFile").addEventListener("change",()=>{const f=$("avatarFile").files[0];if(!f)return;if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>2*1024*1024){setMessage(msg,"Выбери JPG, PNG или WebP до 2 МБ.","error");$("avatarFile").value="";return;}const url=URL.createObjectURL(f);$("avatarView").innerHTML=`<img src="${url}" alt="">`;});
 $("resetAvatar").addEventListener("click",()=>{$("avatarFile").value="";render();setMessage(msg,"Выбор аватара сброшен.");});
 $("logoutBtn").addEventListener("click",()=>signOut().catch(e=>setMessage(msg,e.message,"error")));
 $("logoutLink").addEventListener("click",e=>{e.preventDefault();signOut().catch(e=>setMessage(msg,e.message,"error"));});
 $("deleteAccountBtn").addEventListener("click",async()=>{if($("deleteConfirm").value!=="DELETE"){setMessage($("deleteMessage"),"Введи DELETE для подтверждения.","error");return;}if(!confirm("Удалить аккаунт CleanStream без возможности восстановления?"))return;
  const btn=$("deleteAccountBtn");btn.disabled=true;setMessage($("deleteMessage"),"Отправляем запрос…");
  try{const {data:{session}}=await supabase.auth.getSession();const {data,error}=await supabase.functions.invoke("delete-account",{body:{confirmation:"DELETE"},headers:{Authorization:`Bearer ${session.access_token}`}});if(error)throw error;if(data?.deleted){await supabase.auth.signOut();location.href=siteUrl("");}else throw new Error(data?.message||"Функция не подтвердила удаление.");}
  catch(err){setMessage($("deleteMessage"),`Удаление не выполнено: ${err.message}`,"error");}
  finally{btn.disabled=false;}
 });
}

import {supabase,$,setMessage,requireUser,validateSlug,money,pageShell,siteUrl} from "./app.js";
pageShell();
const form=$("creatorForm"), msg=$("creatorMessage");
let ctx=null, creator=null, busy=false;

function setBusy(value){busy=value;$("saveCreator").disabled=value;$("publishCreator").disabled=value;$("unpublishCreator").disabled=value||!creator||creator.status!=="published";}
async function load(){
  const {data,error}=await supabase.from("creators").select("*").eq("user_id",ctx.user.id).maybeSingle();
  if(error)throw error;
  creator=data;
  if(data){
    $("creatorName").value=data.display_name||"";
    $("slug").value=data.slug||"";
    $("description").value=data.description||"";
    $("twitch").value=data.twitch_channel||"";
    $("price").value=((data.monthly_price_cents||0)/100).toFixed(2);
    $("creatorStatus").textContent=data.status==="published"?"Опубликован":"Черновик";
    $("creatorSlug").textContent="/"+data.slug;
    $("creatorPrice").textContent=money(data.monthly_price_cents,data.currency);
    $("publicLink").href=siteUrl("creator/?slug="+encodeURIComponent(data.slug));
    $("publishCreator").textContent=data.status==="published"?"Обновить публикацию":"Опубликовать";
    $("unpublishCreator").disabled=data.status!=="published";
  }else{
    $("creatorStatus").textContent="Не создан";$("creatorSlug").textContent="—";$("creatorPrice").textContent="—";
    $("publicLink").href=siteUrl("creator/");$("unpublishCreator").disabled=true;
  }
}
async function save(status){
  if(!ctx)throw new Error("Сессия не загружена. Обнови страницу и войди снова.");
  const display_name=$("creatorName").value.trim();
  const slug=$("slug").value.trim().toLowerCase();
  const description=$("description").value.trim();
  const twitch_channel=$("twitch").value.trim().replace(/^@/,"");
  const price=Number($("price").value);
  if(!display_name)throw new Error("Укажи имя канала.");
  if(!validateSlug(slug))throw new Error("Адрес должен содержать 3–40 символов: латинские буквы, цифры и дефис; без дефиса в начале и конце.");
  if(!Number.isFinite(price)||price<0||price>999)throw new Error("Цена должна быть от 0 до 999 EUR.");
  const payload={user_id:ctx.user.id,display_name,slug,description,twitch_channel:twitch_channel||null,monthly_price_cents:Math.round(price*100),currency:"EUR",status,updated_at:new Date().toISOString()};
  let result;
  if(creator) result=await supabase.from("creators").update(payload).eq("id",creator.id).select().single();
  else result=await supabase.from("creators").insert(payload).select().single();
  if(result.error)throw result.error;
  creator=result.data;
  await load();
  setMessage(msg,status==="published"?"Профиль опубликован и добавлен в каталог.":"Профиль сохранён как черновик.","success");
}
async function runSave(status){
  if(busy)return;
  setBusy(true);setMessage(msg,"Сохраняем…");
  try{await save(status);}catch(err){setMessage(msg,err.message||"Не удалось сохранить профиль.","error");}
  finally{setBusy(false);}
}

// This listener is registered before awaiting auth/database calls, so the browser never submits the form as a page navigation.
form.addEventListener("submit",e=>{e.preventDefault();e.stopPropagation();runSave(creator?.status||"draft");});
$("saveCreator").addEventListener("click",e=>{e.preventDefault();runSave(creator?.status||"draft");});
$("publishCreator").addEventListener("click",e=>{e.preventDefault();runSave("published");});
$("unpublishCreator").addEventListener("click",e=>{e.preventDefault();if(creator)runSave("draft");});

try{
  ctx=await requireUser();
  if(ctx){await load();setMessage(msg,"Заполни данные канала и сохрани профиль. Для появления в каталоге нажми «Опубликовать».");}
}catch(err){setMessage(msg,`Не удалось открыть кабинет: ${err.message||err}`,"error");}

import {pageShell,loadPublishedCreators,renderCreatorCard,$,setMessage} from "./app.js";
pageShell();let creators=[];
const grid=$("creatorGrid"),search=$("creatorSearch");
function render(){const q=(search.value||"").trim().toLowerCase();const rows=creators.filter(c=>(c.display_name+" "+c.slug+" "+(c.description||"")).toLowerCase().includes(q));grid.innerHTML=rows.length?rows.map(renderCreatorCard).join(""):'<div class="empty">Пока нет опубликованных профилей. Загляни позже.</div>';}
search.addEventListener("input",render);
try{creators=await loadPublishedCreators();render();}catch(e){grid.innerHTML='<div class="empty">Не удалось загрузить каталог. Проверь настройки Supabase и доступ SELECT для опубликованных профилей.</div>';setMessage($("homeMessage"),e.message,"error");}

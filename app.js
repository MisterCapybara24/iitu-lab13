const data = window.LAB_DATA;
const $ = id => document.getElementById(id);
let visible = 1000, page = 0, timer = null, selected = null;
const reviewed = new Set();
const colors = {Low:'green',Medium:'yellow',High:'red'};
const names = {Low:'Низкий',Medium:'Средний',High:'Высокий'};
for(let i=1;i<=10;i++){const u=`user_${String(i).padStart(2,'0')}`; $('user').add(new Option(u,u));}
function filtered(){return data.events.slice(0,visible).filter(e=>($('filter').value==='all'||e.level===$('filter').value||($('filter').value==='ai'&&e.prediction===1))&&($('user').value==='all'||e.user===$('user').value));}
function render(){
 const events=data.events.slice(0,visible), rows=filtered();
 page=Math.max(0,Math.min(page,Math.ceil(rows.length/10)-1));
 $('count').textContent=visible; $('suspects').textContent=events.filter(e=>e.prediction).length;
 $('alerts').textContent=events.filter(e=>e.alert).length;
 $('recall').textContent=(data.metrics.recall*100).toFixed(1)+'%';
 $('rows').innerHTML=rows.slice(page*10,page*10+10).map(e=>`<tr><td>${e.id}</td><td><b>${e.user}</b><div class="muted">${e.server}</div></td><td>${e.kind}</td><td><span class="badge bg-${e.prediction?'purple':'secondary'}-lt">${e.prediction?'Подозрение':'Норма'}</span></td><td><span class="badge bg-${colors[e.level]}-lt">${e.risk.toFixed(3)} · ${names[e.level]}</span></td><td><button class="btn btn-sm" data-id="${e.id}">${reviewed.has(e.id)?'Проверено ✓':'Подробнее'}</button></td></tr>`).join('')||'<tr><td colspan="6" class="text-center muted">Нет событий по выбранным условиям.</td></tr>';
 $('page-info').textContent=`${rows.length? page*10+1:0}–${Math.min(page*10+10,rows.length)} из ${rows.length}`;
 $('prev').disabled=page===0; $('next').disabled=(page+1)*10>=rows.length;
 $('chart').innerHTML=Array.from({length:20},(_,i)=>{const chunk=events.slice(i*50,i*50+50); const risk=chunk.length?chunk.reduce((s,e)=>s+e.risk,0)/chunk.length:0;return `<div style="height:${risk*100}%;background:${chunk.length?(risk>=.7?'#e37982':risk>=.3?'#e5aa53':'#8f89ee'):'#e8e9f1'}" title="События ${i*50+1}–${(i+1)*50}: средний риск ${risk.toFixed(3)}"></div>`}).join('');
 $('stages').innerHTML=['Подбор пароля','Сканирование портов','Необычная передача'].map((kind,i)=>`<div class="stage"><span><b>0${i+1}</b> &nbsp; ${kind}</span><span>${events.filter(e=>e.kind===kind&&e.prediction).length} / ${events.filter(e=>e.kind===kind).length} замечено</span></div>`).join('');
}
function stop(){clearInterval(timer);timer=null;$('play').textContent='▶ Проиграть события';}
$('play').onclick=()=>{if(timer){stop();return;}visible=0;page=0;render();$('play').textContent='Ⅱ Остановить';timer=setInterval(()=>{visible=Math.min(1000,visible+25);render();if(visible===1000)stop();},120);};
$('reset').onclick=()=>{stop();visible=1000;page=0;render();};
$('filter').onchange=$('user').onchange=()=>{page=0;render();};
$('prev').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};
$('rows').onclick=event=>{const button=event.target.closest('[data-id]');if(!button)return;selected=data.events[Number(button.dataset.id)-1];const e=selected;
 const f=Math.min(e.failed_logins/10,1), c=Math.min(e.unusual_connections/20,1), d=Math.min(e.data_transfer/1000,1);
 $('detail-title').textContent=`Событие №${e.id}`;
 $('detail-body').innerHTML=`<p><b>${e.kind}</b><br>${e.user} → ${e.server}</p><p>Признаки — накопленная активность за сеанс:<br>Ошибки входа: <b>${e.failed_logins}</b> → ${f.toFixed(2)} × 0.3<br>Необычные соединения: <b>${e.unusual_connections}</b> → ${c.toFixed(2)} × 0.4<br>Передано: <b>${e.data_transfer} МБ</b> → ${d.toFixed(2)} × 0.3</p><p><b>Итог: ${e.risk.toFixed(3)} — ${names[e.level]} риск.</b><br>Прогноз ИИ: ${e.prediction?'подозрение':'норма'}.<br>Уведомление: ${e.alert?'да, риск ≥ 0.7':'нет, риск < 0.7'}.</p><p class="note">${e.alert?'Проверьте историю входов и назначение передачи данных. Решение принимает аналитик.':'Сравните прогноз с контекстом: большой объём может быть резервной копией.'}</p><details><summary>Правильный ответ симулятора</summary><p>${e.actual?'Синтетическая атака':'Легитимная активность'}. Эта метка не передаётся модели при прогнозировании.</p></details>`;
 $('review').textContent=reviewed.has(e.id)?'Уже проверено ✓':'Отметить как проверенное';$('review').disabled=reviewed.has(e.id);$('detail').showModal();};
$('close').onclick=()=>$('detail').close();
$('review').onclick=()=>{if(selected)reviewed.add(selected.id);$('detail').close();render();};
$('export').onclick=()=>{const rows=filtered(),keys=['id','user','server','kind','failed_logins','unusual_connections','data_transfer','prediction','risk','level','alert']; const csv='\ufeff'+[keys.join(','),...rows.map(e=>keys.map(k=>'"'+String(e[k]).replaceAll('"','""')+'"').join(','))].join('\r\n'); const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='lab13-events.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
render();

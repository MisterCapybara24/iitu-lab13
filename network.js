// Схема проигрывает те же 1000 записей, что и журнал. Сетевых запросов нет.
const mapEvents=window.LAB_DATA.events;
const mapNames=['Алия','Тимур','Дана','Арман','Мадина','Ерлан','Сауле','Нурлан','Айгерим','Данияр'];
let mapPosition=0,mapTimer=null,mapSpeed=1,mapSelection=null;
const mapEl=id=>document.getElementById(id);

function networkMarkup(){
 let svg='<svg viewBox="0 0 900 480" role="group" aria-label="Учебная сеть: десять пользователей и пять серверов"><g class="net-links">';
 for(let u=0;u<10;u++)for(let s=0;s<5;s++)svg+=`<line id="net-link-${u}-${s}" x1="200" y1="${36+u*44}" x2="680" y2="${58+s*88}"/>`;
 svg+='</g><g id="net-packets"></g>';
 for(let u=0;u<10;u++)svg+=`<g class="net-node net-user" data-net-user="${u}" role="button" tabindex="0" aria-label="${mapNames[u]}, user_${String(u+1).padStart(2,'0')}"><rect x="15" y="${16+u*44}" width="205" height="40" rx="8" fill="transparent"/><circle cx="200" cy="${36+u*44}" r="10"/><text x="178" y="${41+u*44}" text-anchor="end">${mapNames[u]}</text></g>`;
 for(let s=0;s<5;s++)svg+=`<g class="net-node net-server" data-net-server="${s}" role="button" tabindex="0" aria-label="Сервер SRV-0${s+1}"><rect class="net-hit" x="660" y="${34+s*88}" width="225" height="48" rx="8" fill="transparent"/><rect class="server-icon" x="668" y="${42+s*88}" width="25" height="32" rx="4"/><path d="M674 ${51+s*88}h13 M674 ${59+s*88}h13"/><text x="712" y="${63+s*88}">SRV-0${s+1}</text></g>`;
 return svg+'</svg>';
}
mapEl('network-map').innerHTML=networkMarkup();
function selectedEvents(){const rows=mapEvents.slice(0,mapPosition);if(!mapSelection)return rows;return rows.filter(e=>e[mapSelection.kind]===mapSelection.value);}
function renderNetwork(){
 const rows=mapEvents.slice(0,mapPosition),recent=rows.slice(-5);
 mapEl('net-count').textContent=mapPosition;
 mapEl('net-suspects').textContent=rows.filter(e=>e.prediction).length;
 mapEl('net-alerts').textContent=rows.filter(e=>e.alert).length;
 mapEl('net-progress').value=mapPosition;
 mapEl('net-position').textContent=`${mapPosition} / 1000 событий`;
 mapEl('net-state').textContent=mapPosition===1000?'Прогон завершён. Выберите узел и разберите события.':mapTimer?'События проходят через учебную сеть…':mapPosition?'Пауза. Можно изучить любой узел.':'Нажмите «Запустить» и наблюдайте за соединениями.';
 document.querySelectorAll('.net-links line').forEach(line=>line.setAttribute('class',''));
 let packets='';
 recent.forEach((e,i)=>{const u=Number(e.user.slice(-2))-1,s=Number(e.server.slice(-2))-1,signal=e.alert?'danger':e.prediction?'suspect':'normal';const line=mapEl(`net-link-${u}-${s}`);line.setAttribute('class',`net-${signal}`);const x=270+i*85,y=(36+u*44)+(58+s*88-(36+u*44))*((x-200)/480);packets+=`<circle cx="${x}" cy="${y}" r="5" class="packet net-${signal}"/>`;});
 mapEl('net-packets').innerHTML=packets;
 document.querySelectorAll('.net-node').forEach(node=>{const user=node.dataset.netUser,server=node.dataset.netServer;const value=user!==undefined?`user_${String(Number(user)+1).padStart(2,'0')}`:`SRV-0${Number(server)+1}`;node.classList.toggle('selected',!!mapSelection&&mapSelection.value===value);node.setAttribute('aria-pressed',String(!!mapSelection&&mapSelection.value===value));});
 const selection=selectedEvents();
 mapEl('net-detail-title').textContent=mapSelection?mapSelection.title:'Последние события';
 mapEl('net-detail-summary').textContent=mapSelection?`${selection.length} событий · ${selection.filter(e=>e.prediction).length} подозрений ИИ · ${selection.filter(e=>e.alert).length} высокого риска`:'Нажмите на пользователя или сервер — здесь появится его история.';
 mapEl('net-detail-rows').innerHTML=selection.slice(-4).reverse().map(e=>`<div class="net-event"><span><b>№${e.id} · ${e.user} → ${e.server}</b><small>${e.kind}</small></span><span class="badge bg-${colors[e.level]}-lt">${e.risk.toFixed(3)} · ${names[e.level]}</span></div>`).join('')||'<p class="muted">Пока нет обработанных событий.</p>';
}
function pauseNetwork(){clearInterval(mapTimer);mapTimer=null;mapEl('net-play').textContent=mapPosition===1000?'↻ Ещё раз':'▶ Продолжить';renderNetwork();}
function startNetwork(){if(mapPosition===1000)mapPosition=0;mapTimer=setInterval(()=>{mapPosition=Math.min(1000,mapPosition+5*mapSpeed);renderNetwork();if(mapPosition===1000)pauseNetwork();},100);mapEl('net-play').textContent='Ⅱ Пауза';renderNetwork();}
mapEl('net-play').onclick=()=>mapTimer?pauseNetwork():startNetwork();
mapEl('net-reset').onclick=()=>{pauseNetwork();mapPosition=0;mapSelection=null;mapEl('net-play').textContent='▶ Запустить';renderNetwork();};
mapEl('net-speed').onclick=()=>{mapSpeed=mapSpeed===4?1:mapSpeed*2;mapEl('net-speed').textContent=`Скорость ×${mapSpeed}`;};
mapEl('net-progress').oninput=event=>{const targetPosition=Number(event.target.value);pauseNetwork();mapPosition=targetPosition;renderNetwork();mapEl('net-play').textContent=mapPosition===1000?'↻ Ещё раз':'▶ Продолжить';};
function selectNetworkNode(event){const node=event.target.closest('.net-node');if(!node)return;if(event.type==='keydown'&&!['Enter',' '].includes(event.key))return;event.preventDefault();if(node.dataset.netUser!==undefined){const u=Number(node.dataset.netUser);mapSelection={kind:'user',value:`user_${String(u+1).padStart(2,'0')}`,title:`${mapNames[u]} · user_${String(u+1).padStart(2,'0')}`};}else{const s=Number(node.dataset.netServer);mapSelection={kind:'server',value:`SRV-0${s+1}`,title:`Сервер SRV-0${s+1}`};}renderNetwork();}
mapEl('network-map').onclick=selectNetworkNode;
mapEl('network-map').onkeydown=selectNetworkNode;
mapEl('net-clear').onclick=()=>{mapSelection=null;renderNetwork();};
renderNetwork();


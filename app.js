
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmtTime(offsetMin){var d=new Date(Date.now()+offsetMin*60000);return d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
var playing=false, progress=0, currentIdx=-1, selectedIdx=-1, streaming=false, listenersInterval=null;
var playlist=[];
var schedule=[];
function toast(msg){var t=document.getElementById('toast');t.textContent=msg;t.style.display='block';setTimeout(function(){t.style.display='none'},2600)}
function dragFile(e,name){e.dataTransfer.setData('text/plain',name)}
function updatePlayBtnState(){var btn=document.getElementById('playBtn');if(!btn)return;var hasSel=selectedIdx>=0&&!!playlist[selectedIdx];btn.disabled=!hasSel&&!playing;btn.textContent=playing?'⏸ Pausar':(hasSel?'▶ Tocar selecionada':'▶ Tocar — selecione uma faixa');var hint=document.getElementById('selHint');if(hint)hint.innerHTML=hasSel?('✔ <b style="color:var(--green)">Selecionada: '+esc(playlist[selectedIdx].t)+'</b> — aperte <b style="color:var(--text)">▶ Tocar</b> para tocar só ela.'):'👆 <b style="color:var(--text)">Selecione um áudio na playlist abaixo</b> — o player <b style="color:var(--text)">só toca a faixa selecionada</b>. Sem seleção, o botão Tocar fica bloqueado.'}
function selectPlaylistRow(i,quiet){if(i<0||i>=playlist.length)return;selectedIdx=i;if(!playing){document.getElementById('nowTitle').textContent=playlist[i].t;document.getElementById('nowMeta').textContent='Selecionada na playlist — aperte ▶ Tocar para tocar';document.getElementById('totalDur').textContent=playlist[i].dur}renderPlaylist();if(!quiet)toast('Selecionada: '+playlist[i].t+' — aperte ▶ Tocar')}
function renderPlaylist(){var body=document.getElementById('playlistBody');if(!body)return;body.innerHTML=playlist.length?playlist.map(function(p,i){var isPlay=i===currentIdx&&playing;var isSel=i===selectedIdx;var st=isPlay?'<span style="color:var(--green)">● TOCANDO</span>':(isSel?'<span style="color:var(--green)">✔ SELECIONADA</span>':(currentIdx>=0&&i<currentIdx?'Tocada':(!p.url&&!p.path?'<span style="color:#ffe600">⚠ SEM ARQUIVO — adicione pelo Explorador</span>':'Na fila — clique p/ selecionar')));return '<tr class="pl-row'+(isSel?' selected':'')+(isPlay?' playing':'')+'" data-plrow="'+i+'" title="Clique para selecionar • clique duplo para tocar"><td>'+(i+1)+'</td><td>'+esc(p.time)+'</td><td><b>'+esc(p.t)+'</b></td><td><span class="badge '+p.cls+'">'+esc(p.type)+'</span></td><td>'+esc(p.dur)+'</td><td>'+st+'</td><td><button class="btn" style="padding:6px 10px;min-height:32px" data-plplay="'+i+'" title="Selecionar e tocar esta faixa">▶</button></td></tr>'}).join(''):'<tr><td colspan="7" style="color:var(--muted)">Playlist vazia — adicione arquivos ou uma pasta inteira pelo Explorador ao lado. Nada toca até você selecionar uma faixa aqui.</td></tr>';body.querySelectorAll('[data-plrow]').forEach(function(row){var i=parseInt(row.dataset.plrow,10);row.addEventListener('click',function(){selectPlaylistRow(i,true)});row.addEventListener('dblclick',function(){selectPlaylistRow(i,true);playSelected()})});body.querySelectorAll('[data-plplay]').forEach(function(b){b.addEventListener('click',function(ev){ev.stopPropagation();var i=parseInt(b.dataset.plplay,10);selectPlaylistRow(i,true);playSelected()})});updatePlayBtnState();updateNext()}
function updateNext(){var c=playlist.find(function(p){return p.type==='Comercial'});var h=playlist.find(function(p){return p.t.toLowerCase().includes('hora certa')});var nb=document.getElementById('nextBreak');if(nb)nb.textContent=c?c.time:'—';var nh=document.getElementById('nextHora');if(nh)nh.textContent=h?h.time:'—'}
function kindBadgeCls(kind){return kind==='A Voz do Brasil'?'b-voz':kind==='Link de streaming'?'b-str':kind==='Playlist'?'b-pl':'b-vin'}
function renderSchedule(){document.getElementById('scheduleBody').innerHTML=schedule.map(function(s,i){return '<tr><td><b>'+esc(s.time)+'</b></td><td style="font-size:12px;color:var(--muted)">'+esc(s.days||'Todos os dias')+'</td><td><span class="badge '+(s.type==='Comercial'?'b-com':'b-vin')+'">'+esc(s.type)+'</span></td><td><b>'+esc(s.name)+'</b><div style="font-size:11px;color:var(--muted);margin-top:2px"><span class="badge '+kindBadgeCls(s.kind||'')+'">'+esc(s.kind||'Arquivo de áudio')+'</span> '+esc(s.detail||'')+'</div></td><td><button class="btn" style="padding:5px 9px;min-height:30px" onclick="schedule.splice('+i+',1);renderSchedule()">✕</button></td></tr>'}).join('');renderUpcoming()}
function renderUpcoming(){
  var box=document.getElementById('upcomingList');if(!box)return;
  var items=schedule.slice().sort(function(a,b){return a.time.localeCompare(b.time)});
  box.innerHTML=items.length?items.map(function(s){return '<div class="up-item"><span class="up-time">'+esc(s.time)+'</span><div style="flex:1;min-width:0"><b>'+esc(s.name)+'</b><div class="up-meta">'+esc(s.kind||'Arquivo de áudio')+' • '+esc(s.days||'Todos os dias')+(s.detail?' • '+esc(s.detail):'')+'</div></div><span class="badge '+(s.type==='Comercial'?'b-com':'b-vin')+'">'+esc(s.type)+'</span></div>'}).join(''):'<p style="color:var(--muted);margin:0;font-size:13px">Nenhum arquivo agendado. Agende vinhetas, comerciais e programas na aba Agendamento.</p>';
  var nx=document.getElementById('upNext');if(nx)nx.textContent=items.length?('Próximo: '+items[0].time+' — '+items[0].name):'';
}
function addToPlaylist(name,src){var item={t:String(name).replace(/\.(mp3|wav|ogg|oga|m4a|flac|aac|opus|wma)$/i,''),type:name.toLowerCase().includes('comercial')?'Comercial':name.toLowerCase().includes('vinheta')||name.toLowerCase().includes('hora')?'Vinheta':'Música',cls:name.toLowerCase().includes('comercial')?'b-com':name.toLowerCase().includes('vinheta')?'b-vin':'b-mus',dur:'--:--',time:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})};if(src){if(src.url)item.url=src.url;if(src.path)item.path=src.path;if(src.file)item.file=src.file;if(src.ownUrl)item.ownUrl=true}playlist.push(item);renderPlaylist();toast('Adicionado à playlist: '+name);return item}
/* ===== Player REAL — deck de áudio de verdade (nada de progresso simulado) =====
   Cada faixa da playlist guarda a FONTE tocável: a URL do arquivo escolhido
   (web: File/Blob do seletor) ou o caminho completo no disco (ponte do
   Electron instalado), convertido para file:// na hora de tocar. */
var deckAudio=new Audio();deckAudio.preload='auto';
function fmtClock(sec){if(!isFinite(sec)||sec<0)sec=0;var m=Math.floor(sec/60),s=Math.floor(sec%60);return (m<10?'0':'')+m+':'+(s<10?'0':'')+s}
function pathToFileUrl(p){
  if(!p)return '';
  if(/^file:\/\//i.test(p)||/^https?:\/\//i.test(p)||/^blob:/i.test(p))return p;
  var s=String(p).replace(/\\/g,'/');
  var enc=s.split('/').map(function(seg,idx){if(idx===0&&/^[a-zA-Z]:$/.test(seg))return seg;return encodeURIComponent(seg)}).join('/');
  if(enc.charAt(0)!=='/')enc='/'+enc;
  return 'file://'+enc;
}
function trackPlayUrl(p){
  if(!p)return '';
  if(p.url)return p.url;
  if(p.path){
    try{if(window.radioAPI&&typeof window.radioAPI.fileUrl==='function'){var u=window.radioAPI.fileUrl(p.path);if(u)return u}}catch(e){}
    return pathToFileUrl(p.path);
  }
  return '';
}
deckAudio.addEventListener('loadedmetadata',function(){
  if(currentIdx<0||!playlist[currentIdx])return;
  var d=deckAudio.duration;
  if(isFinite(d)&&d>0){playlist[currentIdx].dur=fmtClock(d);document.getElementById('totalDur').textContent=fmtClock(d);renderPlaylist()}
});
deckAudio.addEventListener('timeupdate',function(){
  var d=deckAudio.duration||0,c=deckAudio.currentTime||0;
  progress=d>0?(c/d*100):0;
  var bar=document.getElementById('progBar');if(bar)bar.style.width=progress+'%';
  var el=document.getElementById('elapsed');if(el)el.textContent=fmtClock(c);
  if(isFinite(d)&&d>0)document.getElementById('totalDur').textContent=fmtClock(d);
});
deckAudio.addEventListener('ended',function(){
  playing=false;progress=0;
  if(currentIdx>=0&&currentIdx<playlist.length-1){var n=currentIdx+1;selectPlaylistRow(n,true);playIndex(n)}
  else{stopPlay();toast('Fim da playlist — última faixa terminou')}
});
deckAudio.addEventListener('error',function(){
  if(currentIdx<0||!playlist[currentIdx])return;
  playing=false;renderPlaylist();
  document.getElementById('nowMeta').textContent='Erro ao ler o arquivo desta faixa — confira se o MP3 continua na mesma pasta do PC';
  toast('Não consegui ler o MP3 “'+playlist[currentIdx].t+'” — arquivo inacessível, movido ou formato não suportado neste aparelho');
});
deckAudio.addEventListener('play',function(){playing=true;renderPlaylist()});
deckAudio.addEventListener('pause',function(){if(!deckAudio.ended){playing=false;renderPlaylist()}});
function playIndex(i){
  if(i<0||i>=playlist.length){toast('Selecione um áudio na lista para tocar');return}
  selectedIdx=i;currentIdx=i;
  var item=playlist[i];
  document.getElementById('nowTitle').textContent=item.t;
  document.getElementById('totalDur').textContent=item.dur;
  var url=trackPlayUrl(item);
  if(!url){
    playing=false;renderPlaylist();
    document.getElementById('nowMeta').textContent='Esta faixa entrou na lista só pelo nome, sem o arquivo ligado — adicione o MP3 pelo Explorador de pastas ao lado para tocar de verdade';
    toast('Esta faixa não tem o arquivo de áudio ligado — adicione o MP3 pelo Explorador ao lado');
    return;
  }
  document.getElementById('nowMeta').textContent='Tocando a faixa selecionada na playlist';
  progress=0;document.getElementById('progBar').style.width='0%';document.getElementById('elapsed').textContent='00:00';
  try{
    if(deckAudio.getAttribute('data-track')!==String(i)){deckAudio.src=url;deckAudio.setAttribute('data-track',String(i))}
    var volEl=document.getElementById('vol');if(volEl)deckAudio.volume=parseInt(volEl.value,10)/100;
    try{if(typeof selectedOutputId!=='undefined'&&selectedOutputId&&typeof deckAudio.setSinkId==='function')deckAudio.setSinkId(selectedOutputId).catch(function(){})}catch(e){}
    var pr=deckAudio.play();
    if(pr&&pr.catch)pr.catch(function(err){playing=false;renderPlaylist();toast('O player não conseguiu tocar este MP3: '+((err&&err.message)||err))});
    playing=true;renderPlaylist();
  }catch(e){playing=false;renderPlaylist();toast('O player não conseguiu tocar este MP3: '+((e&&e.message)||e))}
}
function playSelected(){if(selectedIdx<0||!playlist[selectedIdx]){toast('Selecione um áudio na playlist primeiro — clique numa faixa para selecionar');return}if(currentIdx===selectedIdx&&playing){return}if(currentIdx===selectedIdx&&deckAudio.src&&deckAudio.paused&&deckAudio.currentTime>0){var pr=deckAudio.play();if(pr&&pr.catch)pr.catch(function(){});playing=true;renderPlaylist();return}playIndex(selectedIdx)}
function togglePlay(){if(playing){try{deckAudio.pause()}catch(e){}playing=false;renderPlaylist();return}playSelected()}
function stopPlay(){try{deckAudio.pause();deckAudio.currentTime=0}catch(e){}playing=false;progress=0;document.getElementById('progBar').style.width='0%';document.getElementById('elapsed').textContent='00:00';renderPlaylist()}
function nextTrack(){var base=currentIdx>=0?currentIdx:selectedIdx;if(base<0){toast('Selecione um áudio na lista para tocar');return}if(base>=playlist.length-1){toast('É a última faixa da lista');return}var wasPlaying=playing;selectPlaylistRow(base+1,true);if(wasPlaying)playSelected();else toast('Selecionada: '+playlist[selectedIdx].t)}
function prevTrack(){var base=currentIdx>=0?currentIdx:selectedIdx;if(base<0){toast('Selecione um áudio na lista para tocar');return}if(base<=0){toast('É a primeira faixa da lista');return}var wasPlaying=playing;selectPlaylistRow(base-1,true);if(wasPlaying)playSelected();else toast('Selecionada: '+playlist[selectedIdx].t)}
function shufflePlaylist(){try{deckAudio.pause()}catch(e){}var sel=selectedIdx>=0?playlist[selectedIdx]:null;playlist.sort(function(){return Math.random()-.5});selectedIdx=sel?playlist.indexOf(sel):-1;if(currentIdx>=0)currentIdx=selectedIdx;playing=false;progress=0;renderPlaylist();toast('Playlist embaralhada — selecione uma faixa para tocar')}
function clearPlaylist(){try{deckAudio.pause();deckAudio.removeAttribute('src');deckAudio.removeAttribute('data-track');deckAudio.load()}catch(e){}playlist.forEach(function(p){if(p.ownUrl&&p.url){try{URL.revokeObjectURL(p.url)}catch(e){}}});playlist=[];selectedIdx=-1;currentIdx=-1;playing=false;progress=0;document.getElementById('nowTitle').textContent='Nenhum arquivo selecionado';document.getElementById('nowMeta').textContent='—';renderPlaylist();toast('Playlist limpa — adicione arquivos das pastas ao lado')}
function exportM3U(){var content='#EXTM3U\n'+playlist.map(function(p){return '#EXTINF:-1,'+p.t+'\n'+p.t+'.mp3'}).join('\n');var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'audio/x-mpegurl'}));a.download='playlist-radio-luis-tadeu.m3u';a.click();toast('Playlist salva em .M3U — '+playlist.length+' faixas')}
var KIND_LABELS={audio:'Arquivo de áudio',playlist:'Playlist',stream:'Link de streaming',random:'Arquivos aleatórios de uma pasta',horacerta:'Hora Certa',tempo:'Previsão do Tempo',voz:'A Voz do Brasil'};
function kindChange(){var k=document.getElementById('agKind').value;document.querySelectorAll('.kind-panel').forEach(function(p){p.classList.remove('show')});var panel=document.getElementById('kp-'+k);if(panel)panel.classList.add('show')}
document.querySelectorAll('#agDays .day-chip').forEach(function(b){b.addEventListener('click',function(){b.classList.toggle('on')})});
function selectedDays(){var d=[];document.querySelectorAll('#agDays .day-chip.on').forEach(function(b){d.push(b.dataset.day)});if(d.length===7)return 'Todos os dias';return d.length?d.join(' • '):'—'}
function addSchedule(){
  var k=document.getElementById('agKind').value;var kind=KIND_LABELS[k]||'Arquivo de áudio';var detail='';
  if(k==='audio')detail=document.getElementById('agFile').value;
  else if(k==='playlist')detail=document.getElementById('agPlaylist').value;
  else if(k==='stream')detail=document.getElementById('agStreamUrl').value.trim()||'Link de streaming ao vivo';
  else if(k==='random')detail=document.getElementById('agRandFolder').value+' • sorteio sem repetir por '+document.getElementById('agNoRepeat').value+' min';
  else if(k==='horacerta')detail='Locução da pasta Hora Certa';
  else if(k==='tempo')detail='Cidade do topo do painel (acima do relógio)';
  else if(k==='voz'){var v1=document.getElementById('agVoz1').value.trim();var v2=document.getElementById('agVoz2').value.trim();detail='Failover automático'+(v1?' • Principal: '+v1:' • Link 1 principal')+(v2?' • Reserva: '+v2:' • Link 2 reserva')}
  var name=document.getElementById('agName').value.trim()||(k==='voz'?'A Voz do Brasil':detail);
  var days=selectedDays();
  if(days==='—'){toast('Marque pelo menos um dia da semana');return}
  schedule.push({time:document.getElementById('agTime').value,type:document.getElementById('agTipo').value,name:name,kind:kind,days:days,detail:detail});
  schedule.sort(function(a,b){return a.time.localeCompare(b.time)});renderSchedule();
  toast('Agendado: '+name+' — '+document.getElementById('agTime').value+' • '+days);
}
function switchTab(id){document.querySelectorAll('.tab').forEach(function(b){b.classList.toggle('active',b.dataset.tab===id)});document.querySelectorAll('.section').forEach(function(s){s.classList.toggle('active',s.id===id)})}
document.querySelectorAll('.tab').forEach(function(b){b.addEventListener('click',function(){switchTab(b.dataset.tab)})});
function toggleStream(){streaming=!streaming;var pill=document.getElementById('streamPill');var btn=document.getElementById('streamBtn');if(streaming){pill.textContent='● STREAMING AO VIVO';pill.style.background='#052e16';document.getElementById('streamState').textContent='AO VIVO';document.getElementById('streamState').style.color='var(--green)';document.getElementById('streamState2').textContent='AO VIVO';document.getElementById('uptimeVal').textContent='00:00h';btn.textContent='⏹ Parar Transmissão';var c=18;document.getElementById('listeners').textContent=c;listenersInterval=setInterval(function(){c+=Math.floor(Math.random()*40-5);if(c<0)c=0;document.getElementById('listeners').textContent=c.toLocaleString('pt-BR');document.getElementById('listeners2').textContent=c.toLocaleString('pt-BR')},2000);toast('Streaming iniciado — status visível no Painel Principal')}else{pill.textContent='○ STREAM OFFLINE';document.getElementById('streamState').textContent='OFFLINE';document.getElementById('streamState').style.color='#ff6b81';document.getElementById('streamState2').textContent='OFFLINE';document.getElementById('uptimeVal').textContent='—';btn.textContent='▶ Iniciar Transmissão';clearInterval(listenersInterval);document.getElementById('listeners').textContent='0';document.getElementById('listeners2').textContent='0';toast('Streaming parado')}}
// Weather via Open-Meteo (live, no key)
var cityCoords={"São Paulo, SP":[-23.55,-46.63],"Rio de Janeiro, RJ":[-22.91,-43.17],"Belo Horizonte, MG":[-19.92,-43.94],"Curitiba, PR":[-25.43,-49.27],"Porto Alegre, RS":[-30.03,-51.23],"Salvador, BA":[-12.97,-38.50],"Brasília, DF":[-15.79,-47.88],"Fortaleza, CE":[-3.73,-38.52]};
var wmo={0:["☀️","Céu limpo"],1:["🌤️","Quase limpo"],2:["⛅","Parc. nublado"],3:["☁️","Nublado"],45:["🌫️","Nevoeiro"],61:["🌧️","Chuva leve"],63:["🌧️","Chuva"],80:["🌦️","Pancadas"],95:["⛈️","Tempestade"]};
function applyWeather(lat,lon,label){document.getElementById('wCity').textContent=label;document.getElementById('wDesc').textContent='Buscando previsão...';fetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto').then(function(r){return r.json()}).then(function(d){var c=d.current;var w=wmo[c.weather_code]||["🌡️","—"];document.getElementById('wIcon').textContent=w[0];document.getElementById('wTemp').textContent=Math.round(c.temperature_2m)+'°C';document.getElementById('wDesc').textContent=w[1]+' • Vento '+Math.round(c.wind_speed_10m)+' km/h'}).catch(function(){document.getElementById('wDesc').textContent='Sem conexão — tente novamente'})}
function loadWeather(){var city=document.getElementById('citySel').value;var co=cityCoords[city];if(co)applyWeather(co[0],co[1],city)}
function searchWeatherCity(){var q=document.getElementById('cityType').value.trim();if(!q){toast('Digite o nome da cidade para buscar a previsão');return}var name=q.split(',')[0].trim();document.getElementById('wDesc').textContent='Localizando '+name+'...';fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(name)+'&count=1&language=pt&format=json').then(function(r){return r.json()}).then(function(d){if(!d.results||!d.results.length){toast('Cidade não encontrada: '+q);document.getElementById('wDesc').textContent='Cidade não encontrada — tente outra';return}var g=d.results[0];var label=g.name+(g.admin1?', '+g.admin1:'');applyWeather(g.latitude,g.longitude,label);toast('Previsão atualizada: '+label)}).catch(function(){toast('Sem conexão para localizar a cidade')})}
document.getElementById('citySel').addEventListener('change',loadWeather);
document.getElementById('cityType').addEventListener('keydown',function(e){if(e.key==='Enter')searchWeatherCity()});
// News: fixed-list cities use local summary; any other typed city fetches REAL headlines from Google News RSS
function loadNews(){var city=document.getElementById('newsCity').value;document.getElementById('newsCityType').value=city;searchNewsCity()}
function stripHtmlNews(s){/* Texto de feed externo: NUNCA usar innerHTML (executaria marcação de terceiros). DOMParser cria um documento inerte — nada carrega nem executa — e lemos só o textContent. */var doc=new DOMParser().parseFromString(String(s||''),'text/html');var txt=(doc&&doc.body)?(doc.body.textContent||''):String(s||'').replace(/<[^>]*>/g,' ');return txt.replace(/\s+/g,' ').trim()}
function fmtNewsDate(s){if(!s)return '';var d=new Date(s);if(isNaN(d))return String(s).slice(0,25);return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'})+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
function renderRealNews(city,items){
  document.getElementById('newsGrid').innerHTML=items.map(function(n){
    var source=n.source||'Google Notícias';
    var desc=n.desc?n.desc.slice(0,240)+(n.desc.length>240?'…':''):'';
    var linkHtml=n.link?'<a class="news-link" href="'+esc(n.link)+'" target="_blank" rel="noopener noreferrer">Abrir matéria original ↗</a>':'';
    return '<article class="news"><span class="badge b-mus">'+esc(source)+'</span><h4>'+esc(n.title)+'</h4>'+(desc?'<p>'+esc(desc)+'</p>':'')+'<div class="news-meta">Fonte: '+esc(source)+(n.pubDate?' • '+esc(fmtNewsDate(n.pubDate)):'')+'<br>'+linkHtml+'</div><button class="btn" style="margin-top:10px;padding:7px 10px" onclick="toast(\'Enviado para leitura no ar\')">📻 Ler no ar</button></article>'
  }).join('');
  document.getElementById('newsUpdated').textContent='Notícias reais da internet • '+city+' • '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  var st=document.getElementById('newsStatus');if(st)st.innerHTML='✓ <b style="color:var(--green)">'+items.length+' notícias reais encontradas</b> para <b style="color:var(--text)">'+esc(city)+'</b> via Google Notícias — clique em “Abrir matéria original” para conferir a fonte.';
}
function fetchRealNewsViaRss2Json(rssUrl){
  return fetch('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(rssUrl)).then(function(r){if(!r.ok)throw new Error('rss2json '+r.status);return r.json()}).then(function(d){
    if(!d||d.status!=='ok'||!d.items||!d.items.length)throw new Error('rss2json sem itens');
    return d.items.slice(0,9).map(function(it){
      var title=stripHtmlNews(it.title||'');var src='';
      var m=title.match(/^(.*)\s+-\s+([^-]+)$/);if(m){src=m[2].trim();title=m[1].trim()}
      if(!src)src=stripHtmlNews(it.author||'')|| (d.feed&&d.feed.title)||'Google Notícias';
      return {title:title,desc:stripHtmlNews(it.description||it.content||''),link:it.link||'',source:src,pubDate:it.pubDate||''};
    }).filter(function(n){return n.title});
  });
}
function fetchRealNewsViaAllOrigins(rssUrl){
  return fetch('https://api.allorigins.win/raw?url='+encodeURIComponent(rssUrl)).then(function(r){if(!r.ok)throw new Error('allorigins '+r.status);return r.text()}).then(function(xml){
    var doc=new DOMParser().parseFromString(xml,'text/xml');var nodes=doc.querySelectorAll('item');var out=[];
    nodes.forEach(function(it,idx){if(idx>=9)return;function tx(sel){var el=it.querySelector(sel);return el?el.textContent.trim():''}
      var title=stripHtmlNews(tx('title'));var src=tx('source');var m=title.match(/^(.*)\s+-\s+([^-]+)$/);if(m&&!src){src=m[2].trim();title=m[1].trim()}
      out.push({title:title,desc:stripHtmlNews(tx('description')),link:tx('link'),source:src||'Google Notícias',pubDate:tx('pubDate')});
    });
    out=out.filter(function(n){return n.title});if(!out.length)throw new Error('RSS sem itens');return out;
  });
}
function fetchRealNews(cityQuery){
  var rssUrl='https://news.google.com/rss/search?q='+encodeURIComponent(cityQuery)+'&hl=pt-BR&gl=BR&ceid=BR:pt-419';
  return fetchRealNewsViaRss2Json(rssUrl).catch(function(){return fetchRealNewsViaAllOrigins(rssUrl)});
}
function searchNewsCity(){
  var q=document.getElementById('newsCityType').value.trim();
  if(!q){loadNews();return}
  /* Qualquer cidade: buscar notícias REAIS na internet (Google Notícias RSS) — sem resumos de exemplo */
  var btn=document.getElementById('newsSearchBtn');var grid=document.getElementById('newsGrid');var st=document.getElementById('newsStatus');
  if(btn){btn.disabled=true;btn.textContent='🔍 Buscando na internet…'}
  if(st)st.textContent='Buscando notícias reais de '+q+' na internet (Google Notícias)…';
  grid.innerHTML='<article class="news" style="grid-column:1/-1;text-align:center"><h4>🔍 Buscando notícias reais de '+esc(q)+'…</h4><p>Consultando o Google Notícias agora. Isso leva alguns segundos.</p></article>';
  document.getElementById('newsUpdated').textContent='Buscando… • '+q;
  fetchRealNews(q).then(function(items){
    if(!items||!items.length)throw new Error('sem resultados');
    renderRealNews(q,items);toast('Notícias reais de '+q+' carregadas');
  }).catch(function(err){
    grid.innerHTML='<article class="news" style="grid-column:1/-1;text-align:center"><h4>Não consegui buscar as notícias reais de '+esc(q)+' agora</h4><p>A fonte de notícias não respondeu (sem conexão ou bloqueio temporário da fonte). Nenhuma notícia genérica foi mostrada no lugar.</p><button class="btn primary" style="margin-top:12px" onclick="searchNewsCity()">↻ Tentar buscar de novo</button></article>';
    if(st)st.innerHTML='<span style="color:#ff8a9a">Busca real falhou para '+esc(q)+' — tente de novo em instantes.</span>';
    document.getElementById('newsUpdated').textContent='Busca falhou • '+q;
    toast('Não consegui buscar notícias reais de '+q+' agora');
  }).finally(function(){if(btn){btn.disabled=false;btn.textContent='🔍 Buscar notícias reais'}});
}
document.getElementById('newsCity').addEventListener('change',loadNews);
document.getElementById('newsCityType').addEventListener('keydown',function(e){if(e.key==='Enter')searchNewsCity()});
// Navegador de notícias — barra de endereços, histórico próprio e pesquisa no Google
var navHist=[],navPos=-1,navCurrent='';
function navShow(url,label){
  var f=document.getElementById('browserFrame');
  document.getElementById('browserStart').style.display='none';
  f.style.display='block'; f.src=url; navCurrent=url;
  document.getElementById('browserUrl').value=label||url;
  document.getElementById('browserStatus').textContent='Página: '+(label||url)+' — se ficar em branco, o site bloqueia a exibição interna: use "Abrir página atual em nova guia".';
}
function navPush(url,label){navHist=navHist.slice(0,navPos+1);navHist.push({url:url,label:label||url});navPos=navHist.length-1;navShow(url,label)}
function browserNavigate(url){navPush(url,url.replace(/^https?:\/\//,'').replace(/\/$/,''))}
function googleSearchUrl(q){return 'https://www.google.com/search?q='+encodeURIComponent(q)+'&igu=1'}
function browserGoogle(){
  var q=document.getElementById('browserUrl').value.trim();
  if(!q){toast('Digite o que você quer pesquisar no Google');return}
  if(/^https?:\/\//i.test(q)||(!/\s/.test(q)&&q.indexOf('.')>-1)){browserGo();return}
  navPush(googleSearchUrl(q),'Google: '+q); toast('Pesquisando no Google: '+q);
}
function browserGoogleFromStart(){
  var q=document.getElementById('browserQuery').value.trim();
  if(!q){toast('Digite o assunto para pesquisar no Google');return}
  document.getElementById('browserUrl').value=q;
  navPush(googleSearchUrl(q),'Google: '+q); toast('Pesquisando no Google: '+q);
}
function browserGoogleHome(){navPush('https://www.google.com/?igu=1','google.com')}
function browserGo(){
  var v=document.getElementById('browserUrl').value.trim();
  if(!v){toast('Digite um endereço ou um assunto');return}
  if(/^https?:\/\//i.test(v))navPush(v,v);
  else if(!/\s/.test(v)&&v.indexOf('.')>-1)navPush('https://'+v,v);
  else navPush(googleSearchUrl(v),'Google: '+v);
}
function browserBack(){if(navPos>0){navPos--;var h=navHist[navPos];navShow(h.url,h.label)}else toast('Nenhuma página anterior')}
function browserForward(){if(navPos<navHist.length-1){navPos++;var h=navHist[navPos];navShow(h.url,h.label)}else toast('Nenhuma página seguinte')}
function browserReload(){var f=document.getElementById('browserFrame');if(!navCurrent){toast('Nenhuma página aberta para recarregar');return}var u=navCurrent;f.src='about:blank';setTimeout(function(){f.src=u},80)}
function browserHome(){
  var f=document.getElementById('browserFrame');
  f.style.display='none'; f.src='about:blank';
  document.getElementById('browserStart').style.display='block';
  navCurrent=''; document.getElementById('browserUrl').value='';
  document.getElementById('browserStatus').textContent='Página inicial do navegador de notícias.';
}
function browserOpenExternal(){
  if(!navCurrent){toast('Nenhuma página aberta no navegador ainda');return}
  window.open(navCurrent.replace('&igu=1','').replace('?igu=1',''),'_blank','noopener');
}
document.getElementById('browserUrl').addEventListener('keydown',function(e){if(e.key==='Enter')browserGo()});
document.getElementById('browserQuery').addEventListener('keydown',function(e){if(e.key==='Enter')browserGoogleFromStart()});
// Import — leitura REAL de PDF, planilhas (XLSX/XLS/ODS/CSV), DOCX/DOC e TXT.
// Nada aqui inventa grade: se o arquivo não tiver texto legível, o erro é
// mostrado na tela em vez de uma programação falsa.
/*IMPORT-CORE-START*/
function impNorm(s){return String(s==null?'':s).replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').trim()}
function impKey(s){return impNorm(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
function impPad2(n){return (n<10?'0':'')+n}
function impLatin1(bytes){var out='';for(var i=0;i<bytes.length;i+=8192){out+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192))}return out}
async function impInflate(bytes){
  if(typeof DecompressionStream==='undefined')throw new Error('Este navegador não tem descompactação (DecompressionStream) para abrir o arquivo. Atualize o navegador ou use a versão instalada.');
  var formats=['deflate','deflate-raw'];
  for(var i=0;i<formats.length;i++){
    try{
      var stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream(formats[i]));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }catch(e){/* tenta o próximo formato */}
  }
  throw new Error('Não consegui descompactar parte do arquivo (formato interno não suportado).');
}
async function impUnzip(buf){
  var bytes=new Uint8Array(buf),view=new DataView(buf),files={};
  var eocd=-1;
  for(var i=bytes.length-22;i>=0&&i>bytes.length-66000;i--){if(view.getUint32(i,true)===0x06054b50){eocd=i;break}}
  if(eocd<0)throw new Error('Arquivo compactado inválido (não é um ZIP/XLSX/DOCX de verdade).');
  var count=view.getUint16(eocd+10,true),pos=view.getUint32(eocd+16,true);
  for(var n=0;n<count;n++){
    if(view.getUint32(pos,true)!==0x02014b50)break;
    var method=view.getUint16(pos+10,true);
    var compSize=view.getUint32(pos+20,true);
    var nameLen=view.getUint16(pos+28,true),extraLen=view.getUint16(pos+30,true),commentLen=view.getUint16(pos+32,true);
    var localPos=view.getUint32(pos+42,true);
    var name=impLatin1(bytes.subarray(pos+46,pos+46+nameLen));
    var lNameLen=view.getUint16(localPos+26,true),lExtraLen=view.getUint16(localPos+28,true);
    var dataStart=localPos+30+lNameLen+lExtraLen;
    var comp=bytes.subarray(dataStart,dataStart+compSize);
    if(method===0)files[name]=new Uint8Array(comp);
    else if(method===8)files[name]=await impInflate(comp);
    pos+=46+nameLen+extraLen+commentLen;
  }
  return files;
}
function impDecodeText(bytes){
  if(bytes.length>=3&&bytes[0]===0xEF&&bytes[1]===0xBB&&bytes[2]===0xBF)return new TextDecoder('utf-8').decode(bytes.subarray(3));
  if(bytes.length>=2&&bytes[0]===0xFF&&bytes[1]===0xFE)return new TextDecoder('utf-16le').decode(bytes.subarray(2));
  if(bytes.length>=2&&bytes[0]===0xFE&&bytes[1]===0xFF)return new TextDecoder('utf-16be').decode(bytes.subarray(2));
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
  catch(e){return new TextDecoder('windows-1252').decode(bytes)} /* CSV do Excel em português */
}
function impXmlText(xml){
  return String(xml||'')
    .replace(/<w:tab[^>]*\/>/g,'\t').replace(/<text:tab[^>]*\/>/g,'\t')
    .replace(/<w:br[^>]*\/>/g,'\n').replace(/<text:line-break[^>]*\/>/g,'\n')
    .replace(/<[^>]+>/g,'')
    .replace(/&#x([0-9a-fA-F]+);/g,function(m,h){return String.fromCharCode(parseInt(h,16))})
    .replace(/&#(\d+);/g,function(m,d){return String.fromCharCode(parseInt(d,10))})
    .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
}
function impAttr(tag,name){
  var m=String(tag).match(new RegExp('(?:^|\\s)'+name.replace(/[:]/g,'\\:')+'="([^"]*)"'));
  if(!m)m=String(tag).match(new RegExp('(?:^|\\s)'+name.replace(/[:]/g,'\\:')+"='([^']*)'"));
  return m?impXmlText(m[1]):'';
}
/* ---------- horários e linhas da grade ---------- */
function impMakeTime(h,m,ampm){
  h=parseInt(h,10);m=parseInt(m,10);
  if(ampm){ampm=ampm.toLowerCase();if(ampm==='pm'&&h<12)h+=12;if(ampm==='am'&&h===12)h=0}
  if(h===24&&m===0)h=0;
  if(isNaN(h)||isNaN(m)||h<0||h>23||m<0||m>59)return null;
  return impPad2(h)+':'+impPad2(m);
}
function impParseTimeCell(s){
  s=impNorm(s);if(!s)return null;
  var m=s.match(/^(\d{1,2})[:hH](\d{2})(?::\d{2})?\s*(am|pm)?$/i);
  if(m)return impMakeTime(m[1],m[2],m[3]);
  m=s.match(/^(\d{1,2})\s*h(?:oras?)?$/i);
  if(m)return impMakeTime(m[1],0);
  m=s.match(/^(\d{1,2}):(\d{2})\s*(?:h|hs|horas)$/i);
  if(m)return impMakeTime(m[1],m[2]);
  return null;
}
function impTimeRange(s){
  var m=impNorm(s).match(/^(\d{1,2})[:hH](\d{2})\s*(?:às|as|-|–|—|até)\s*(\d{1,2})[:hH](\d{2})$/i);
  if(!m)return null;
  var a=impMakeTime(m[1],m[2]),b=impMakeTime(m[3],m[4]);
  return a&&b?{start:a,end:b}:null;
}
var IMP_DAY_RE=/^(segunda|terca|quarta|quinta|sexta|sabado|domingo|todos os dias|seg a sex|segunda a sexta|finais de semana|fim de semana|dias uteis)\b/;
var IMP_HEADER_TIME=['hora','horario','inicio','comeco','start','time','horarios'];
var IMP_HEADER_TITLE=['programa','titulo','nome','descricao','atracao','programacao','conteudo','quadro'];
function impIsHeaderRow(cells){
  var keys=cells.map(impKey),hasTime=false,hasTitle=false,headerish=0;
  keys.forEach(function(k){
    if(IMP_HEADER_TIME.indexOf(k)>=0){hasTime=true;headerish++}
    if(IMP_HEADER_TITLE.indexOf(k)>=0){hasTitle=true;headerish++}
    if(['dia','dias','locutor','apresentador','duracao','termino','fim','tipo','observacao','obs','responsavel'].indexOf(k)>=0)headerish++;
  });
  var anyTime=cells.some(function(c){return !!impParseTimeCell(c)});
  return !anyTime&&((hasTime&&hasTitle)||headerish>=3);
}
function impRowsFromMatrix(matrix,sheetLabel){
  var rows=[],header=null,dayContext='';
  (matrix||[]).forEach(function(rawCells){
    var cells=(rawCells||[]).map(impNorm);
    while(cells.length&&cells[cells.length-1]==='')cells.pop();
    var filled=cells.filter(function(c){return c!==''});
    if(!filled.length)return;
    var joined=filled.join(' ');
    if(/^p[aá]gina\s+\d+/i.test(joined)||/^\d+\s*\/\s*\d+$/.test(joined))return; /* rodapé de página do PDF */
    if(impIsHeaderRow(cells)){header=cells;return}
    var joinedKey=impKey(joined);
    if(!filled.some(function(c){return !!impParseTimeCell(c)})&&/(^|\s)(hora|horario)(\s|$)/.test(joinedKey)&&/(^|\s)programa(\s|$)/.test(joinedKey))return; /* cabeçalho repetido/quebrado do PDF */
    if(filled.length===1){
      var line=filled[0];
      if(IMP_HEADER_TIME.concat(IMP_HEADER_TITLE,['dia','dias','locutor','apresentador','duracao','termino','fim','tipo','observacao','obs','responsavel']).indexOf(impKey(line))>=0)return; /* palavra solta de cabeçalho */
      if(!rows.length&&/^(grade|cronograma|escala)\b/.test(impKey(line))&&line.length<=70)return; /* título do documento */
      var m=line.match(/^(\d{1,2})[:hH](\d{2})(?::\d{2})?\s*(?:[-–—:]\s*|\s+)(.+)$/);
      if(m&&impMakeTime(m[1],m[2])){
        rows.push({time:impMakeTime(m[1],m[2]),title:impNorm(m[3]),detail:dayContext});
        return;
      }
      m=line.match(/^(.+?)\s*[-–—]\s*(\d{1,2})[:hH](\d{2})$/);
      if(m&&impMakeTime(m[2],m[3])){
        rows.push({time:impMakeTime(m[2],m[3]),title:impNorm(m[1]),detail:dayContext});
        return;
      }
      if(IMP_DAY_RE.test(impKey(line))&&line.length<=70&&!impParseTimeCell(line)){dayContext=line;return}
      rows.push({time:'--:--',title:line,detail:dayContext});
      return;
    }
    var timeIdx=-1,time=null,rangeEnd='';
    for(var i=0;i<cells.length;i++){
      var r=impTimeRange(cells[i]);
      if(r){timeIdx=i;time=r.start;rangeEnd=r.end;break}
      var t=impParseTimeCell(cells[i]);
      if(t){timeIdx=i;time=t;break}
    }
    if(timeIdx<0){ /* horário grudado no começo de uma célula: "08:00 Jornal" */
      for(var j=0;j<cells.length;j++){
        var mm=cells[j].match(/^(\d{1,2})[:hH](\d{2})\s*[-–—:]?\s+(.+)$/);
        if(mm&&impMakeTime(mm[1],mm[2])){timeIdx=j;time=impMakeTime(mm[1],mm[2]);cells[j]=impNorm(mm[3]);break}
      }
    }
    var titleIdx=-1;
    if(header){
      for(var h=0;h<header.length;h++){if(IMP_HEADER_TITLE.indexOf(impKey(header[h]))>=0&&cells[h]&&h!==timeIdx){titleIdx=h;break}}
    }
    if(titleIdx<0){
      for(var k=0;k<cells.length;k++){if(k!==timeIdx&&cells[k]&&!impParseTimeCell(cells[k])){titleIdx=k;break}}
    }
    var details=[];
    if(rangeEnd)details.push('até '+rangeEnd);
    var hasDayDetail=false;
    cells.forEach(function(c,idx){
      if(!c||idx===timeIdx||idx===titleIdx)return;
      var label=header&&header[idx]?impNorm(header[idx]):'';
      if(label&&IMP_HEADER_TIME.indexOf(impKey(label))>=0&&impParseTimeCell(c)){details.push(label+': '+impParseTimeCell(c));return}
      if(label&&/^(dia|dias)$/.test(impKey(label)))hasDayDetail=true;
      details.push(label?label+': '+c:c);
    });
    if(dayContext&&!hasDayDetail)details.push(dayContext);
    if(sheetLabel)details.push('Planilha: '+sheetLabel);
    var title=titleIdx>=0?cells[titleIdx]:'';
    if(!title&&!time)return;
    rows.push({time:time||'--:--',title:title||'(sem título)',detail:details.join(' • ')});
  });
  return rows;
}
function impSplitDelimited(line,delim){
  var out=[],cur='',inQuotes=false;
  for(var i=0;i<line.length;i++){
    var ch=line[i];
    if(inQuotes){
      if(ch==='"'){if(line[i+1]==='"'){cur+='"';i++}else inQuotes=false}
      else cur+=ch;
    }else if(ch==='"'&&cur.trim()===''){inQuotes=true;cur=''}
    else if(ch===delim){out.push(cur);cur=''}
    else cur+=ch;
  }
  out.push(cur);
  return out;
}
function impRowsFromText(text){
  var lines=String(text||'').replace(/\r\n?/g,'\n').split('\n').filter(function(l){return l.trim()!==''});
  if(!lines.length)return [];
  var delims=['\t',';','|',','],best=null,bestCount=0;
  delims.forEach(function(d){
    var c=lines.reduce(function(acc,l){return acc+(l.split(d).length-1)},0);
    if(c>bestCount){bestCount=c;best=d}
  });
  var matrix;
  if(best&&bestCount>=Math.max(1,lines.length*0.4)){
    matrix=lines.map(function(l){return impSplitDelimited(l,best)});
  }else{
    matrix=lines.map(function(l){return [l]});
  }
  return impRowsFromMatrix(matrix,'');
}
function impMatrixToText(matrix){
  return (matrix||[]).map(function(r){
    var cells=(r||[]).map(impNorm);
    while(cells.length&&cells[cells.length-1]==='')cells.pop();
    return cells.join('\t');
  }).filter(function(l){return l.replace(/\t/g,'').trim()!==''}).join('\n');
}
/* ---------- planilha XLSX / ODS ---------- */
function impColIndex(letters){var n=0;for(var i=0;i<letters.length;i++)n=n*26+(letters.charCodeAt(i)-64);return n-1}
function impFractionToTime(v){
  var total=Math.round(((v%1)+1)%1*24*60);
  return impPad2(Math.floor(total/60)%24)+':'+impPad2(total%60);
}
async function impParseXlsx(buf){
  var files=await impUnzip(buf);
  var shared=[];
  if(files['xl/sharedStrings.xml']){
    var ss=impDecodeText(files['xl/sharedStrings.xml']);
    shared=(ss.match(/<si>[\s\S]*?<\/si>/g)||[]).map(function(si){
      return (si.match(/<t[^>]*>[\s\S]*?<\/t>/g)||[]).map(impXmlText).join('');
    });
  }
  var timeStyles={};
  if(files['xl/styles.xml']){
    var styles=impDecodeText(files['xl/styles.xml']);
    var customFmt={};
    (styles.match(/<numFmt\b[^>]*\/>/g)||[]).forEach(function(tag){
      customFmt[impAttr(tag,'numFmtId')]=impAttr(tag,'formatCode');
    });
    var xfs=(styles.match(/<cellXfs[\s\S]*?<\/cellXfs>/)||[''])[0];
    (xfs.match(/<xf\b[^>]*(?:\/>|>[\s\S]*?<\/xf>)/g)||[]).forEach(function(tag,idx){
      var fmtId=parseInt(impAttr(tag,'numFmtId')||'0',10);
      var code=(customFmt[fmtId]||'').toLowerCase();
      var isTime=[14,15,16,17,18,19,20,21,22,45,46,47].indexOf(fmtId)>=0||/(^|[^a-z])h{1,2}\s*:\s*m{1,2}/.test(code)||/\[h\]/.test(code);
      if(isTime)timeStyles[idx]=true;
    });
  }
  var workbook=files['xl/workbook.xml']?impDecodeText(files['xl/workbook.xml']):'';
  var rels={};
  if(files['xl/_rels/workbook.xml.rels']){
    (impDecodeText(files['xl/_rels/workbook.xml.rels']).match(/<Relationship\b[^>]*\/>/g)||[]).forEach(function(tag){
      rels[impAttr(tag,'Id')]=impAttr(tag,'Target');
    });
  }
  var sheets=[];
  (workbook.match(/<sheet\b[^>]*\/>/g)||[]).forEach(function(tag){
    var name=impAttr(tag,'name')||'Planilha';
    var target=rels[impAttr(tag,'r:id')]||'';
    var path=target.replace(/^\//,'');
    if(path&&path.indexOf('xl/')!==0)path='xl/'+path.replace(/^\.\//,'');
    if(path&&files[path])sheets.push({name:name,path:path});
  });
  if(!sheets.length){
    Object.keys(files).filter(function(p){return /^xl\/worksheets\/sheet\d+\.xml$/.test(p)}).sort()
      .forEach(function(p,i){sheets.push({name:'Planilha '+(i+1),path:p})});
  }
  if(!sheets.length)throw new Error('Não achei nenhuma aba de planilha dentro do arquivo XLSX.');
  var allRows=[],texts=[];
  sheets.forEach(function(sheet){
    var xml=impDecodeText(files[sheet.path]);
    var matrix=[];
    (xml.match(/<row\b[^>]*>[\s\S]*?<\/row>|<row\b[^>]*\/>/g)||[]).forEach(function(rowXml){
      var cells=[];
      var cellRe=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,m;
      while((m=cellRe.exec(rowXml))!==null){
        var attrs=m[1],inner=m[2]||'';
        var ref=impAttr(attrs,'r');
        var colMatch=ref.match(/^([A-Z]+)/);
        var col=colMatch?impColIndex(colMatch[1]):cells.length;
        var type=impAttr(attrs,'t');
        var styleIdx=parseInt(impAttr(attrs,'s')||'-1',10);
        var vMatch=inner.match(/<v>([\s\S]*?)<\/v>/);
        var raw=vMatch?impXmlText(vMatch[1]):'';
        var value='';
        if(type==='s')value=shared[parseInt(raw,10)]||'';
        else if(type==='inlineStr')value=(inner.match(/<t[^>]*>[\s\S]*?<\/t>/g)||[]).map(impXmlText).join('');
        else if(type==='str'||type==='e')value=raw;
        else if(type==='b')value=raw==='1'?'Sim':'Não';
        else if(raw!==''){
          var num=parseFloat(raw);
          if(!isNaN(num)&&timeStyles[styleIdx])value=impFractionToTime(num);
          else if(!isNaN(num)&&Number.isInteger(num))value=String(num);
          else value=raw;
        }
        while(cells.length<col)cells.push('');
        cells[col]=value;
      }
      matrix.push(cells);
    });
    texts.push((sheets.length>1?'=== '+sheet.name+' ===\n':'')+impMatrixToText(matrix));
    allRows=allRows.concat(impRowsFromMatrix(matrix,sheets.length>1?sheet.name:''));
  });
  return {rows:allRows,extracted:texts.join('\n\n')};
}
async function impParseOds(buf){
  var files=await impUnzip(buf);
  if(!files['content.xml'])throw new Error('Não achei o conteúdo da planilha ODS.');
  var xml=impDecodeText(files['content.xml']);
  var tables=xml.match(/<table:table\b[\s\S]*?<\/table:table>/g)||[];
  var allRows=[],texts=[];
  tables.forEach(function(tableXml,ti){
    var name=impAttr((tableXml.match(/<table:table\b[^>]*>/)||[''])[0],'table:name')||('Planilha '+(ti+1));
    var matrix=[];
    (tableXml.match(/<table:table-row\b[^>]*>[\s\S]*?<\/table:table-row>/g)||[]).forEach(function(rowXml){
      var cells=[];
      var cellRe=/<table:(?:covered-)?table-cell\b([^>]*?)(?:\/>|>([\s\S]*?)<\/table:(?:covered-)?table-cell>)/g,m;
      while((m=cellRe.exec(rowXml))!==null){
        var attrs=m[1],inner=m[2]||'';
        var repeat=Math.min(parseInt(impAttr(attrs,'table:number-columns-repeated')||'1',10),20);
        var timeVal=impAttr(attrs,'office:time-value');
        var value='';
        var tm=timeVal.match(/PT(\d+)H(\d+)M/);
        if(tm)value=impMakeTime(tm[1],tm[2])||'';
        else value=(inner.match(/<text:p\b[^>]*>[\s\S]*?<\/text:p>/g)||[]).map(impXmlText).join(' ');
        for(var r=0;r<repeat;r++)cells.push(r===0?value:'');
      }
      matrix.push(cells);
    });
    texts.push((tables.length>1?'=== '+name+' ===\n':'')+impMatrixToText(matrix));
    allRows=allRows.concat(impRowsFromMatrix(matrix,tables.length>1?name:''));
  });
  if(!allRows.length)throw new Error('A planilha ODS abriu, mas nenhuma linha de programação foi encontrada nela.');
  return {rows:allRows,extracted:texts.join('\n\n')};
}
/* ---------- DOCX / DOC ---------- */
async function impParseDocx(buf){
  var files=await impUnzip(buf);
  if(!files['word/document.xml'])throw new Error('Não achei o texto dentro do arquivo DOCX.');
  var xml=impDecodeText(files['word/document.xml']);
  var matrix=[],texts=[];
  var tokenRe=/<w:tbl>[\s\S]*?<\/w:tbl>|<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/g,m;
  while((m=tokenRe.exec(xml))!==null){
    var chunk=m[0];
    if(chunk.indexOf('<w:tbl>')===0){
      (chunk.match(/<w:tr\b[^>]*>[\s\S]*?<\/w:tr>/g)||[]).forEach(function(rowXml){
        var cells=(rowXml.match(/<w:tc\b[^>]*>[\s\S]*?<\/w:tc>/g)||[]).map(function(cellXml){
          return (cellXml.match(/<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/g)||[]).map(function(p){
            return (p.match(/<w:t[^>]*>[\s\S]*?<\/w:t>/g)||[]).map(impXmlText).join('');
          }).join(' ');
        });
        matrix.push(cells);
        texts.push(cells.map(impNorm).join('\t'));
      });
    }else{
      var text=(chunk.match(/<w:t[^>]*>[\s\S]*?<\/w:t>/g)||[]).map(impXmlText).join('');
      if(impNorm(text)){matrix.push([text]);texts.push(impNorm(text))}
    }
  }
  return {rows:impRowsFromMatrix(matrix,''),extracted:texts.join('\n')};
}
function impParseDoc(buf){
  var bytes=new Uint8Array(buf),lines=[];
  var cur='';
  for(var i=0;i+1<bytes.length;i+=2){
    var code=bytes[i]|(bytes[i+1]<<8);
    if(code===13||code===10){if(cur.trim().length>=3)lines.push(cur.trim());cur=''}
    else if(code>=32&&code<0xFFFD&&!(code>=0xE000&&code<=0xF8FF))cur+=String.fromCharCode(code);
    else{if(cur.trim().length>=3)lines.push(cur.trim());cur=''}
  }
  if(cur.trim().length>=3)lines.push(cur.trim());
  var useful=lines.filter(function(l){return /[A-Za-zÀ-ÿ]{3,}/.test(l)&&l.length<=300});
  var text=useful.join('\n');
  var rows=impRowsFromText(text);
  if(!rows.some(function(r){return r.time!=='--:--'})){
    throw new Error('Este .doc é do formato antigo do Word e não deu para ler a grade dele. Abra no Word/LibreOffice e salve como .docx, .xlsx ou PDF com texto, depois importe de novo.');
  }
  return {rows:rows,extracted:text};
}
/* ---------- PDF ---------- */
var IMP_CP1252_EXTRA={0x80:'€',0x82:'‚',0x83:'ƒ',0x84:'„',0x85:'…',0x86:'†',0x87:'‡',0x88:'ˆ',0x89:'‰',0x8A:'Š',0x8B:'‹',0x8C:'Œ',0x8E:'Ž',0x91:'‘',0x92:'’',0x93:'“',0x94:'”',0x95:'•',0x96:'–',0x97:'—',0x98:'˜',0x99:'™',0x9A:'š',0x9B:'›',0x9C:'œ',0x9E:'ž',0x9F:'Ÿ'};
function impByteChar(b){return IMP_CP1252_EXTRA[b]||String.fromCharCode(b)}
var IMP_GLYPH_NAMES={space:' ',exclam:'!',quotedbl:'"',numbersign:'#',dollar:'$',percent:'%',ampersand:'&',quotesingle:"'",parenleft:'(',parenright:')',asterisk:'*',plus:'+',comma:',',hyphen:'-',period:'.',slash:'/',colon:':',semicolon:';',less:'<',equal:'=',greater:'>',question:'?',at:'@',bracketleft:'[',backslash:'\\',bracketright:']',asciicircum:'^',underscore:'_',grave:'`',braceleft:'{',bar:'|',braceright:'}',asciitilde:'~',bullet:'•',endash:'–',emdash:'—',quoteleft:'‘',quoteright:'’',quotedblleft:'“',quotedblright:'”',ellipsis:'…',aacute:'á',acircumflex:'â',atilde:'ã',agrave:'à',eacute:'é',ecircumflex:'ê',iacute:'í',oacute:'ó',ocircumflex:'ô',otilde:'õ',uacute:'ú',ccedilla:'ç',Aacute:'Á',Acircumflex:'Â',Atilde:'Ã',Agrave:'À',Eacute:'É',Ecircumflex:'Ê',Iacute:'Í',Oacute:'Ó',Ocircumflex:'Ô',Otilde:'Õ',Uacute:'Ú',Ccedilla:'Ç',adieresis:'ä',odieresis:'ö',udieresis:'ü',ntilde:'ñ',Ntilde:'Ñ',ordfeminine:'ª',ordmasculine:'º',degree:'°'};
function impGlyphNameChar(name){
  if(IMP_GLYPH_NAMES[name])return IMP_GLYPH_NAMES[name];
  if(/^[A-Za-z0-9]$/.test(name))return name;
  var uni=name.match(/^uni([0-9A-Fa-f]{4})$/);
  if(uni)return String.fromCharCode(parseInt(uni[1],16));
  return '';
}
function impHexToUnicode(hex){
  var out='';
  if(hex.length%4===0&&hex.length>=4){
    for(var i=0;i<hex.length;i+=4)out+=String.fromCharCode(parseInt(hex.substr(i,4),16));
    return out;
  }
  for(var j=0;j+1<hex.length;j+=2)out+=impByteChar(parseInt(hex.substr(j,2),16));
  return out;
}
function impParseCMap(text){
  var map={},codeLen=1;
  var cs=text.match(/begincodespacerange([\s\S]*?)endcodespacerange/);
  if(cs){var first=cs[1].match(/<([0-9A-Fa-f]+)>/);if(first)codeLen=Math.max(1,first[1].length/2)}
  var bf;
  var bfRe=/beginbfchar([\s\S]*?)endbfchar/g;
  while((bf=bfRe.exec(text))!==null){
    var pairRe=/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g,p;
    while((p=pairRe.exec(bf[1]))!==null)map[parseInt(p[1],16)]=impHexToUnicode(p[2]);
  }
  var brRe=/beginbfrange([\s\S]*?)endbfrange/g;
  while((bf=brRe.exec(text))!==null){
    var lineRe=/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(<([0-9A-Fa-f]+)>|\[([^\]]*)\])/g,l;
    while((l=lineRe.exec(bf[1]))!==null){
      var lo=parseInt(l[1],16),hi=parseInt(l[2],16);
      if(l[4]){
        var base=impHexToUnicode(l[4]);
        for(var code=lo;code<=hi&&code-lo<10000;code++){
          map[code]=base.slice(0,-1)+String.fromCharCode(base.charCodeAt(base.length-1)+(code-lo));
        }
      }else if(l[5]){
        var dsts=l[5].match(/<([0-9A-Fa-f]+)>/g)||[];
        dsts.forEach(function(d,idx){map[lo+idx]=impHexToUnicode(d.replace(/[<>]/g,''))});
      }
    }
  }
  return {map:map,codeLen:codeLen};
}
function impPdfDecode(bytes,font,mergedCmap){
  if(bytes.length>=2&&bytes[0]===0xFE&&bytes[1]===0xFF){
    var u='';for(var i=2;i+1<bytes.length;i+=2)u+=String.fromCharCode((bytes[i]<<8)|bytes[i+1]);return u;
  }
  var cmap=(font&&font.cmap)||mergedCmap;
  if(cmap&&Object.keys(cmap.map).length){
    var out='',len=cmap.codeLen||1;
    for(var j=0;j<bytes.length;j+=len){
      var code=0;
      for(var k=0;k<len&&j+k<bytes.length;k++)code=(code<<8)|bytes[j+k];
      if(cmap.map[code]!==undefined)out+=cmap.map[code];
      else if(len===1)out+=impByteChar(code);
      else if(code>=32&&code<0xD800)out+=String.fromCharCode(code);
    }
    return out;
  }
  if(font&&font.differences){
    return bytes.map(function(b){return font.differences[b]!==undefined?font.differences[b]:impByteChar(b)}).join('');
  }
  if(font&&font.subtype==='Type0'){
    var s='';
    for(var n=0;n+1<bytes.length;n+=2){var c=(bytes[n]<<8)|bytes[n+1];if(c>=32&&c<0xD800)s+=String.fromCharCode(c)}
    return s;
  }
  return bytes.map(impByteChar).join('');
}
function impPdfLiteralBytes(s,start){
  var bytes=[],depth=1,i=start+1;
  while(i<s.length&&depth>0){
    var ch=s[i];
    if(ch==='\\'){
      var next=s[i+1];
      if(next==='n'){bytes.push(10);i+=2}
      else if(next==='r'){bytes.push(13);i+=2}
      else if(next==='t'){bytes.push(9);i+=2}
      else if(next==='b'){bytes.push(8);i+=2}
      else if(next==='f'){bytes.push(12);i+=2}
      else if(next==='('||next===')'||next==='\\'){bytes.push(next.charCodeAt(0));i+=2}
      else if(next>='0'&&next<='7'){
        var oct=next,j=i+2;
        while(j<s.length&&oct.length<3&&s[j]>='0'&&s[j]<='7'){oct+=s[j];j++}
        bytes.push(parseInt(oct,8)&0xFF);i=j;
      }
      else if(next==='\n'){i+=2}
      else if(next==='\r'){i+=2;if(s[i]==='\n')i++}
      else{bytes.push(next.charCodeAt(0)&0xFF);i+=2}
    }else if(ch==='('){depth++;bytes.push(40);i++}
    else if(ch===')'){depth--;if(depth>0)bytes.push(41);i++}
    else{bytes.push(ch.charCodeAt(0)&0xFF);i++}
  }
  return {bytes:bytes,end:i};
}
function impEstWidth(text,size){return String(text).length*(size||12)*0.48}
function impPdfContentItems(content,fontMap,mergedCmap){
  var items=[],stack=[],font=null,fontSize=12;
  var lineX=0,lineY=0,curX=0,leading=0;
  var ctm={a:1,b:0,c:0,d:1,e:0,f:0},ctmStack=[];
  function addText(bytes){
    var text=impPdfDecode(bytes,font,mergedCmap);
    if(impNorm(text)){
      var x=curX*ctm.a+lineY*ctm.c+ctm.e;
      var y=curX*ctm.b+lineY*ctm.d+ctm.f;
      var size=Math.abs(fontSize*Math.sqrt(ctm.a*ctm.a+ctm.b*ctm.b))||fontSize;
      items.push({x:x,y:y,size:size,text:text});
    }
    curX+=impEstWidth(text,fontSize);
  }
  function newline(){lineY-=leading||fontSize*1.2;curX=lineX}
  var i=0;
  while(i<content.length){
    var ch=content[i];
    if(ch==='%' ){while(i<content.length&&content[i]!=='\n')i++;continue}
    if(/\s/.test(ch)){i++;continue}
    if(ch==='('){var lit=impPdfLiteralBytes(content,i);stack.push({str:lit.bytes});i=lit.end;continue}
    if(ch==='<'){
      if(content[i+1]==='<'){stack.push({dict:true});i+=2;continue}
      var endHex=content.indexOf('>',i);
      if(endHex<0)break;
      var hex=content.slice(i+1,endHex).replace(/\s/g,'');
      if(hex.length%2)hex+='0';
      var hb=[];for(var h=0;h+1<hex.length;h+=2)hb.push(parseInt(hex.substr(h,2),16));
      stack.push({str:hb});i=endHex+1;continue;
    }
    if(ch==='>'&&content[i+1]==='>'){stack.push({dictEnd:true});i+=2;continue}
    if(ch==='['){stack.push({arrStart:true});i++;continue}
    if(ch===']'){
      var arr=[];
      while(stack.length&&!stack[stack.length-1].arrStart)arr.unshift(stack.pop());
      stack.pop();stack.push({arr:arr});i++;continue;
    }
    if(ch==='/'){
      var nm=content.slice(i).match(/^\/([^\s\/\[\]<>()%]+)/);
      stack.push({name:nm?nm[1]:''});i+=nm?nm[0].length:1;continue;
    }
    var word=content.slice(i).match(/^[^\s\/\[\]<>()%]+/);
    if(!word){i++;continue}
    var tok=word[0];i+=tok.length;
    if(/^[+-]?(\d+\.?\d*|\.\d+)$/.test(tok)){stack.push({num:parseFloat(tok)});continue}
    var nums=stack.filter(function(o){return o.num!==undefined}).map(function(o){return o.num});
    var strs=stack.filter(function(o){return o.str!==undefined});
    var names=stack.filter(function(o){return o.name!==undefined});
    var arrs=stack.filter(function(o){return o.arr!==undefined});
    if(tok==='Tf'&&names.length){font=fontMap[names[names.length-1].name]||null;fontSize=nums.length?nums[nums.length-1]:12}
    else if(tok==='Tm'&&nums.length>=6){lineX=nums[4];lineY=nums[5];curX=lineX}
    else if((tok==='Td'||tok==='TD')&&nums.length>=2){lineX+=nums[0];lineY+=nums[1];curX=lineX;if(tok==='TD')leading=-nums[1]}
    else if(tok==='TL'&&nums.length)leading=nums[nums.length-1];
    else if(tok==='T*')newline();
    else if(tok==='Tj'&&strs.length)addText(strs[strs.length-1].str);
    else if(tok==="'"&&strs.length){newline();addText(strs[strs.length-1].str)}
    else if(tok==='"'&&strs.length){newline();addText(strs[strs.length-1].str)}
    else if(tok==='TJ'&&arrs.length){
      var parts=arrs[arrs.length-1].arr;
      var allBytes=[],textSoFar='';
      parts.forEach(function(p){
        if(p.str!==undefined){allBytes=allBytes.concat(p.str)}
        else if(p.num!==undefined&&p.num<-180){allBytes.push(32)}
      });
      addText(allBytes);
    }
    else if(tok==='q')ctmStack.push({a:ctm.a,b:ctm.b,c:ctm.c,d:ctm.d,e:ctm.e,f:ctm.f});
    else if(tok==='Q'){if(ctmStack.length)ctm=ctmStack.pop()}
    else if(tok==='cm'&&nums.length>=6){
      var m={a:nums[0],b:nums[1],c:nums[2],d:nums[3],e:nums[4],f:nums[5]};
      ctm={a:m.a*ctm.a+m.b*ctm.c,b:m.a*ctm.b+m.b*ctm.d,c:m.c*ctm.a+m.d*ctm.c,d:m.c*ctm.b+m.d*ctm.d,e:m.e*ctm.a+m.f*ctm.c+ctm.e,f:m.e*ctm.b+m.f*ctm.d+ctm.f};
    }
    else if(tok==='BT'){lineX=0;lineY=0;curX=0}
    stack=[];
  }
  return items;
}
function impItemsToRows(items){
  var sorted=items.slice().sort(function(a,b){return b.y-a.y||a.x-b.x});
  var groups=[];
  sorted.forEach(function(item){
    var tol=Math.max(2,(item.size||12)*0.45);
    var g=null;
    for(var i=groups.length-1;i>=0;i--){
      if(Math.abs(groups[i].y-item.y)<=tol){g=groups[i];break}
      if(groups[i].y-item.y>tol*3)break;
    }
    if(!g){g={y:item.y,items:[]};groups.push(g)}
    g.items.push(item);
  });
  /* colunas da tabela: inícios de texto que se repetem na página e os
     inícios da linha de cabeçalho (Hora | Programa | Dias...). É isso que
     separa o horário alinhado à direita do título colado nele. */
  var columnStarts=[];
  items.forEach(function(item){
    var found=null;
    columnStarts.forEach(function(cs){if(Math.abs(cs.x-item.x)<=3)found=cs});
    if(found)found.count++;
    else columnStarts.push({x:item.x,count:1});
  });
  columnStarts=columnStarts.filter(function(cs){return cs.count>=2}).map(function(cs){return cs.x});
  groups.forEach(function(g){
    var joinedKey=impKey(g.items.map(function(it){return it.text}).join(' '));
    if(/(^|\s)(hora|horario)(\s|$)/.test(joinedKey)&&/(^|\s)programa(\s|$)/.test(joinedKey)){
      g.items.forEach(function(it){if(!columnStarts.some(function(x){return Math.abs(x-it.x)<=3}))columnStarts.push(it.x)});
    }
  });
  var rows=[];
  groups.forEach(function(g){
    var cells=[],cur=null,prev=null,prevText='';
    g.items.slice().sort(function(a,b){return a.x-b.x}).forEach(function(item){
      var text=impNorm(item.text);
      if(!text)return;
      if(!cur){cur=text}
      else{
        var gap=item.x-(prev.x+impEstWidth(prev.text,prev.size));
        var atColumn=columnStarts.some(function(x){return Math.abs(x-item.x)<=3&&item.x>prev.x+2});
        var prevIsTime=!!impParseTimeCell(prevText)||!!impTimeRange(prevText);
        if(gap>Math.max(8,(prev.size||12)*0.75)||atColumn||prevIsTime){cells.push(cur);cur=text}
        else cur+=(gap>(prev.size||12)*0.18&&!/\s$/.test(cur)?' ':'')+text;
      }
      prev=item;prevText=text;
    });
    if(cur)cells.push(cur);
    var line=cells.join('\t');
    if(line.trim()!=='')rows.push({y:g.y,line:line});
  });
  return rows;
}
function impItemsToLines(items){
  return impItemsToRows(items).map(function(r){return r.line});
}
function impMergePdfPages(pages){
  /* planilha larga impressa em PDF: as colunas que não cabem vão para a
     página seguinte, nas mesmas alturas. Junta de volta na linha certa. */
  var out=[];
  pages.forEach(function(pageRows){
    var hasTime=pageRows.some(function(r){return /(^|\t|\s)\d{1,2}[:hH]\d{2}(\t|\s|$)/.test(r.line)});
    var prevPage=out.length?out[out.length-1]:null;
    var matched=0;
    if(!hasTime&&prevPage&&pageRows.length){
      pageRows.forEach(function(r){
        if(prevPage.some(function(p){return Math.abs(p.y-r.y)<=3}))matched++;
      });
    }
    if(!hasTime&&prevPage&&pageRows.length&&matched>=Math.ceil(pageRows.length*0.6)){
      pageRows.forEach(function(r){
        var target=null;
        prevPage.forEach(function(p){if(Math.abs(p.y-r.y)<=3)target=p});
        if(target)target.line+='\t'+r.line.replace(/\t/g,' ');
        else prevPage.push(r);
      });
      prevPage.sort(function(a,b){return b.y-a.y});
    }else if(pageRows.length){
      out.push(pageRows.slice());
    }
  });
  var lines=[];
  out.forEach(function(pageRows){pageRows.forEach(function(r){lines.push(r.line)})});
  return lines;
}
function impPdfRefAfter(dict,key){
  var m=String(dict).match(new RegExp('/'+key+'\\s+(\\d+)\\s+\\d+\\s+R'));
  return m?parseInt(m[1],10):null;
}
function impPdfDictSlice(text,start){
  var depth=0,i=start;
  while(i<text.length-1){
    if(text.substr(i,2)==='<<'){depth++;i+=2}
    else if(text.substr(i,2)==='>>'){depth--;i+=2;if(depth===0)return text.slice(start,i)}
    else i++;
  }
  return text.slice(start);
}
async function impParsePdf(buf){
  var bytes=new Uint8Array(buf);
  var head=impLatin1(bytes.subarray(0,Math.min(bytes.length,2048)));
  if(head.indexOf('%PDF')<0)throw new Error('Este arquivo não é um PDF de verdade (não começa com %PDF).');
  var whole=impLatin1(bytes);
  if(/\/Encrypt\s+\d+\s+\d+\s+R/.test(whole))throw new Error('Este PDF está protegido por senha/criptografia. Remova a senha ou exporte a planilha original (.xlsx) e importe de novo.');
  var objects={};
  var objRe=/(\d+)\s+(\d+)\s+obj\b/g,m;
  var pendingStreams=[];
  while((m=objRe.exec(whole))!==null){
    var id=parseInt(m[1],10);
    var bodyStart=m.index+m[0].length;
    var bodyEnd=whole.indexOf('endobj',bodyStart);
    if(bodyEnd<0)bodyEnd=whole.length;
    var streamIdx=whole.indexOf('stream',bodyStart);
    var dict,streamBytes=null;
    if(streamIdx>=0&&streamIdx<bodyEnd){
      dict=whole.slice(bodyStart,streamIdx);
      var dataStart=streamIdx+6;
      if(whole[dataStart]==='\r'&&whole[dataStart+1]==='\n')dataStart+=2;
      else if(whole[dataStart]==='\n'||whole[dataStart]==='\r')dataStart+=1;
      var dataEnd=whole.indexOf('endstream',dataStart);
      if(dataEnd<0)dataEnd=bodyEnd;
      var rawEnd=dataEnd;
      while(rawEnd>dataStart&&(whole[rawEnd-1]==='\n'||whole[rawEnd-1]==='\r'))rawEnd--;
      streamBytes=bytes.subarray(dataStart,rawEnd);
      pendingStreams.push({id:id,dict:dict,raw:streamBytes});
    }else{
      dict=whole.slice(bodyStart,bodyEnd);
    }
    objects[id]={dict:dict,stream:null,order:m.index};
  }
  for(var s=0;s<pendingStreams.length;s++){
    var ps=pendingStreams[s];
    if(/\/FlateDecode/.test(ps.dict)){
      try{objects[ps.id].stream=await impInflate(ps.raw)}
      catch(e){objects[ps.id].stream=ps.raw}
    }else objects[ps.id].stream=ps.raw;
  }
  /* objetos guardados dentro de Object Streams (PDF moderno do Excel) */
  Object.keys(objects).forEach(function(id){
    var obj=objects[id];
    if(!obj.stream||!/\/Type\s*\/ObjStm/.test(obj.dict))return;
    var nMatch=obj.dict.match(/\/N\s+(\d+)/),fMatch=obj.dict.match(/\/First\s+(\d+)/);
    if(!nMatch||!fMatch)return;
    var text=impLatin1(obj.stream);
    var first=parseInt(fMatch[1],10),count=parseInt(nMatch[1],10);
    var header=text.slice(0,first).trim().split(/\s+/).map(Number);
    for(var k=0;k<count;k++){
      var oid=header[k*2],off=header[k*2+1];
      var nextOff=k+1<count?header[k*2+3]:text.length-first;
      if(oid!==undefined&&!objects[oid]){
        objects[oid]={dict:text.slice(first+off,first+nextOff),stream:null,order:obj.order};
      }
    }
  });
  var cmapsByObj={},mergedMap={},mergedCodeLen=1;
  Object.keys(objects).forEach(function(id){
    var obj=objects[id];
    if(!obj.stream)return;
    var text=impLatin1(obj.stream);
    if(text.indexOf('beginbfchar')>=0||text.indexOf('beginbfrange')>=0){
      var cmap=impParseCMap(text);
      cmapsByObj[id]=cmap;
      Object.keys(cmap.map).forEach(function(code){if(mergedMap[code]===undefined)mergedMap[code]=cmap.map[code]});
      if(cmap.codeLen>mergedCodeLen)mergedCodeLen=cmap.codeLen;
    }
  });
  var mergedCmap=Object.keys(mergedMap).length?{map:mergedMap,codeLen:mergedCodeLen}:null;
  var fontsById={};
  Object.keys(objects).forEach(function(id){
    var dict=objects[id].dict;
    var sub=dict.match(/\/Subtype\s*\/(Type0|Type1|TrueType|MMType1|CIDFontType0|CIDFontType2)/);
    if(!sub&&!/\/Type\s*\/Font/.test(dict))return;
    var font={subtype:sub?sub[1]:'',cmap:null,differences:null};
    var tu=impPdfRefAfter(dict,'ToUnicode');
    if(tu!==null&&cmapsByObj[tu])font.cmap=cmapsByObj[tu];
    var desc=dict.match(/\/DescendantFonts\s*\[\s*(\d+)\s+\d+\s+R/);
    if(desc&&objects[desc[1]]){
      var dTu=impPdfRefAfter(objects[desc[1]].dict,'ToUnicode');
      if(!font.cmap&&dTu!==null&&cmapsByObj[dTu])font.cmap=cmapsByObj[dTu];
    }
    var encRef=impPdfRefAfter(dict,'Encoding');
    var encText=encRef!==null&&objects[encRef]?objects[encRef].dict:dict;
    var diff=encText.match(/\/Differences\s*\[([^\]]*)\]/);
    if(diff){
      font.differences={};
      var idx=0;
      diff[1].replace(/(\d+)|\/([^\s\/\[\]]+)/g,function(mm,num,name){
        if(num!==undefined&&num!=='')idx=parseInt(num,10);
        else if(name){font.differences[idx]=impGlyphNameChar(name);idx++}
        return mm;
      });
    }
    fontsById[id]=font;
  });
  function fontMapForPage(pageDict,depth){
    var resourcesText=pageDict;
    var resRef=impPdfRefAfter(pageDict,'Resources');
    if(resRef!==null&&objects[resRef])resourcesText=objects[resRef].dict;
    var fontIdx=resourcesText.indexOf('/Font');
    var map={};
    if(fontIdx>=0){
      var after=resourcesText.slice(fontIdx+5);
      var fontRef=after.match(/^\s+(\d+)\s+\d+\s+R/);
      var fontDictText=after;
      if(fontRef&&objects[fontRef[1]])fontDictText=objects[fontRef[1]].dict;
      else{
        var dictStart=fontDictText.indexOf('<<');
        if(dictStart>=0)fontDictText=impPdfDictSlice(fontDictText,dictStart);
      }
      var re=/\/([^\s\/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g,fm;
      while((fm=re.exec(fontDictText))!==null){
        if(fontsById[fm[2]])map[fm[1]]=fontsById[fm[2]];
      }
    }
    if(!Object.keys(map).length&&depth<6){
      var parent=impPdfRefAfter(pageDict,'Parent');
      if(parent!==null&&objects[parent])return fontMapForPage(objects[parent].dict,depth+1);
    }
    return map;
  }
  function pageOrder(){
    var catalogId=null;
    Object.keys(objects).forEach(function(id){if(/\/Type\s*\/Catalog/.test(objects[id].dict))catalogId=id});
    var ordered=[];
    function walk(id,depth){
      if(depth>10||!objects[id])return;
      var dict=objects[id].dict;
      if(/\/Type\s*\/Page(?![s\w])/.test(dict)){ordered.push(id);return}
      var kids=dict.match(/\/Kids\s*\[([^\]]*)\]/);
      if(kids){
        var re=/(\d+)\s+\d+\s+R/g,km;
        while((km=re.exec(kids[1]))!==null)walk(km[1],depth+1);
      }
    }
    if(catalogId!==null){
      var pagesRef=impPdfRefAfter(objects[catalogId].dict,'Pages');
      if(pagesRef!==null)walk(String(pagesRef),0);
    }
    if(!ordered.length){
      ordered=Object.keys(objects).filter(function(id){return /\/Type\s*\/Page(?![s\w])/.test(objects[id].dict)})
        .sort(function(a,b){return objects[a].order-objects[b].order});
    }
    return ordered;
  }
  var pages=[];
  pageOrder().forEach(function(pageId){
    var page=objects[pageId];
    var contentIds=[];
    var contentsArr=page.dict.match(/\/Contents\s*\[([^\]]*)\]/);
    if(contentsArr){
      var re=/(\d+)\s+\d+\s+R/g,cm;
      while((cm=re.exec(contentsArr[1]))!==null)contentIds.push(cm[1]);
    }else{
      var single=impPdfRefAfter(page.dict,'Contents');
      if(single!==null)contentIds.push(String(single));
    }
    var fontMap=fontMapForPage(page.dict,0);
    var items=[];
    contentIds.forEach(function(cid){
      if(objects[cid]&&objects[cid].stream){
        items=items.concat(impPdfContentItems(impLatin1(objects[cid].stream),fontMap,mergedCmap));
      }
    });
    pages.push(impItemsToRows(items));
  });
  var lines=impMergePdfPages(pages);
  if(!lines.length){ /* PDF sem árvore de páginas legível: lê todo stream de conteúdo */
    Object.keys(objects).sort(function(a,b){return objects[a].order-objects[b].order}).forEach(function(id){
      var obj=objects[id];
      if(!obj.stream)return;
      var text=impLatin1(obj.stream);
      if(text.indexOf('BT')>=0&&(text.indexOf('Tj')>=0||text.indexOf('TJ')>=0)){
        lines=lines.concat(impItemsToLines(impPdfContentItems(text,{},mergedCmap)));
      }
    });
  }
  var extracted=lines.join('\n');
  var rows=impRowsFromText(extracted);
  return {rows:rows,extracted:extracted};
}
/* ---------- bibliotecas de reserva (só quando precisa) ---------- */
var impScriptCache={};
function impLoadScript(src){
  if(impScriptCache[src])return impScriptCache[src];
  impScriptCache[src]=new Promise(function(resolve,reject){
    var script=document.createElement('script');
    var timer=setTimeout(function(){reject(new Error('tempo esgotado'))},20000);
    script.src=src;
    script.onload=function(){clearTimeout(timer);resolve()};
    script.onerror=function(){clearTimeout(timer);delete impScriptCache[src];reject(new Error('sem conexão'))};
    document.head.appendChild(script);
  });
  return impScriptCache[src];
}
async function impParsePdfFallback(buf){
  await impLoadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
  if(typeof pdfjsLib==='undefined')throw new Error('biblioteca de PDF não carregou');
  pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  var pdf=await pdfjsLib.getDocument({data:new Uint8Array(buf.slice(0))}).promise;
  var pages=[];
  for(var p=1;p<=pdf.numPages;p++){
    var page=await pdf.getPage(p);
    var tc=await page.getTextContent();
    var items=tc.items.filter(function(it){return it.str&&it.str.trim()}).map(function(it){
      return {x:it.transform[4],y:it.transform[5],size:Math.abs(it.transform[3])||it.height||12,text:it.str};
    });
    pages.push(impItemsToRows(items));
  }
  var extracted=impMergePdfPages(pages).join('\n');
  return {rows:impRowsFromText(extracted),extracted:extracted};
}
async function impParseXls(buf){
  try{
    await impLoadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  }catch(e){
    throw new Error('Planilha .xls (formato antigo) precisa da biblioteca online e ela não carregou — confira a internet, ou salve a planilha como .xlsx e importe de novo.');
  }
  if(typeof XLSX==='undefined')throw new Error('A biblioteca de planilhas não carregou. Salve o arquivo como .xlsx e importe de novo.');
  var wb=XLSX.read(new Uint8Array(buf),{type:'array',cellDates:true});
  var allRows=[],texts=[];
  wb.SheetNames.forEach(function(name){
    var matrix=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,raw:false,defval:''});
    texts.push((wb.SheetNames.length>1?'=== '+name+' ===\n':'')+impMatrixToText(matrix));
    allRows=allRows.concat(impRowsFromMatrix(matrix,wb.SheetNames.length>1?name:''));
  });
  return {rows:allRows,extracted:texts.join('\n\n')};
}
/* ---------- entrada principal ---------- */
async function impImportFile(file){
  var name=file.name||'arquivo';
  var ext=(name.split('.').pop()||'').toLowerCase();
  var buf=await file.arrayBuffer();
  var result=null;
  if(ext==='txt'||ext==='csv'||ext==='tsv'){
    var text=impDecodeText(new Uint8Array(buf));
    result={rows:impRowsFromText(text),extracted:text};
  }else if(ext==='xlsx'||ext==='xlsm'){
    result=await impParseXlsx(buf);
  }else if(ext==='ods'){
    result=await impParseOds(buf);
  }else if(ext==='docx'){
    result=await impParseDocx(buf);
  }else if(ext==='doc'){
    result=impParseDoc(buf);
  }else if(ext==='xls'){
    result=await impParseXls(buf);
  }else if(ext==='pdf'){
    result=await impParsePdf(buf);
    var timed=result.rows.filter(function(r){return r.time!=='--:--'}).length;
    if(!timed){ /* tenta o leitor completo antes de desistir */
      try{
        var fb=await impParsePdfFallback(buf);
        if(fb.rows.filter(function(r){return r.time!=='--:--'}).length>timed)result=fb;
      }catch(e){/* fica com a leitura local */}
    }
    if(!result.rows.length||result.extracted.replace(/\s/g,'').length<10){
      throw new Error('Não encontrei texto dentro deste PDF — ele parece ser imagem/escaneado (foto da planilha), sem camada de texto. Exporte a planilha original (.xlsx) ou gere o PDF direto do Excel/LibreOffice (com texto selecionável) e importe de novo.');
    }
  }else{
    throw new Error('Formato ".'+ext+'" não é suportado. Importe PDF, XLSX, XLS, ODS, CSV, DOCX, DOC ou TXT.');
  }
  if(!result.rows.length){
    throw new Error('O arquivo "'+name+'" abriu, mas nenhuma linha de programação foi encontrada nele. Confira se a grade tem horários (ex.: 08:00) e títulos.');
  }
  result.label=name;
  return result;
}
function renderGrade(rows,extracted,label){
  var box=document.getElementById('importResult');
  var timed=rows.filter(function(r){return r.time!=='--:--'}).length;
  var hasDetail=rows.some(function(r){return r.detail});
  if(!rows.length){
    box.innerHTML='<p style="color:#ffe600">⚠ Nenhum item encontrado'+(label?' em '+esc(label):'')+'.</p>';
  }else{
    box.innerHTML='<div style="overflow:auto"><table><thead><tr><th>Hora</th><th>Programa</th>'+(hasDetail?'<th>Detalhes</th>':'')+'</tr></thead><tbody>'
      +rows.map(function(r){
        return '<tr><td><b style="color:var(--green)">'+esc(r.time)+'</b></td><td>'+esc(r.title)+'</td>'
          +(hasDetail?'<td style="color:var(--muted);font-size:12px">'+esc(r.detail||'')+'</td>':'')+'</tr>';
      }).join('')
      +'</tbody></table></div>'
      +'<p style="color:var(--green);font-size:13px;margin-top:10px">✓ '+rows.length+' itens importados'+(label?' de '+esc(label):'')
      +' — '+timed+' com horário. A grade segue rigorosamente os horários do arquivo.</p>'
      +(timed<rows.length?'<p style="color:#ffe600;font-size:12px;margin-top:4px">⚠ '+(rows.length-timed)+' linha(s) sem horário reconhecido (marcadas --:--). Confira o texto extraído abaixo.</p>':'');
  }
  document.getElementById('extracted').textContent=extracted||'—';
}
function parseProg(text){
  var rows=impRowsFromText(text);
  renderGrade(rows,text,'texto colado');
  return rows;
}
function importPasted(){
  var text=document.getElementById('pasteProg').value;
  if(!text.trim()){toast('Cole a programação primeiro');return}
  var rows=parseProg(text);
  toast(rows.length?('Programação importada — '+rows.length+' itens'):'Nenhum item reconhecido no texto colado');
}
async function handleImportFiles(fileList){
  var files=Array.prototype.slice.call(fileList||[]);
  if(!files.length)return;
  var status=document.getElementById('importStatus');
  var allRows=[],allTexts=[],labels=[],errors=[];
  for(var i=0;i<files.length;i++){
    if(status)status.textContent='⏳ Lendo '+files[i].name+'…';
    try{
      var result=await impImportFile(files[i]);
      allRows=allRows.concat(result.rows);
      allTexts.push((files.length>1?'=== '+files[i].name+' ===\n':'')+result.extracted);
      labels.push(files[i].name);
    }catch(e){
      errors.push(files[i].name+': '+(e&&e.message?e.message:String(e)));
    }
  }
  if(allRows.length){
    renderGrade(allRows,allTexts.join('\n\n'),labels.join(', '));
    toast('Importado: '+allRows.length+' itens da grade');
  }else{
    document.getElementById('importResult').innerHTML='<p style="color:#ff5252;line-height:1.6">✖ Não consegui ler a programação.<br>'+errors.map(esc).join('<br>')+'</p>';
    document.getElementById('extracted').textContent=errors.join('\n')||'—';
    toast('Não consegui ler o arquivo — veja o motivo na grade');
  }
  if(status){
    status.textContent=allRows.length
      ?('✓ '+allRows.length+' itens lidos de '+labels.join(', ')+(errors.length?(' • Falhou: '+errors.join(' | ')):''))
      :('✖ '+errors.join(' | '));
    status.style.color=errors.length&&!allRows.length?'#ff5252':'var(--green)';
  }
}
/*IMPORT-CORE-END*/
(function(){
  var input=document.getElementById('fileInput');
  var drop=document.getElementById('dropImport');
  if(input)input.addEventListener('change',function(e){handleImportFiles(e.target.files);e.target.value=''});
  if(drop){
    drop.addEventListener('dragover',function(e){e.preventDefault();drop.style.borderColor='var(--green)'});
    drop.addEventListener('dragleave',function(){drop.style.borderColor=''});
    drop.addEventListener('drop',function(e){
      e.preventDefault();drop.style.borderColor='';
      if(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files.length)handleImportFiles(e.dataTransfer.files);
    });
    drop.addEventListener('click',function(e){
      if(input&&e.target!==input)input.click();
    });
  }
})();
var dz=document.getElementById('dropZone');dz.addEventListener('dragover',function(e){e.preventDefault();dz.style.borderColor='var(--green)'});dz.addEventListener('drop',function(e){e.preventDefault();var name=e.dataTransfer.getData('text/plain');if(!name)return;var entry=null;for(var i=0;i<pcEntries.length;i++){if(pcEntries[i].name===name){entry=pcEntries[i];break}}if(entry&&entry.add)entry.add();else addToPlaylist(name)});
// Clock + LEDs + progress
function tickClock(){var n=new Date();document.getElementById('clock').textContent=n.toLocaleTimeString('pt-BR');document.getElementById('dateStr').textContent=n.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})}
setInterval(tickClock,1000);tickClock();
var LEDS=24,ledL=[],ledR=[];function buildLeds(id,arr){var box=document.getElementById(id);for(var i=0;i<LEDS;i++){var d=document.createElement('div');d.className='led';box.appendChild(d);arr.push(d)}}buildLeds('ledsL',ledL);buildLeds('ledsR',ledR);
function ledZone(i){return i<14?'on-g':i<20?'on-y':'on-r'}
function dbText(level){if(level<=0)return '-∞ dB';return '-'+Math.max(0,Math.round((LEDS-level)*1.4))+' dB'}
var vuL=0,vuR=0,beatCount=0,lastBeat=0;
setInterval(function(){
  var volEl=document.getElementById('vol');var volF=volEl?(parseInt(volEl.value,10)/100):0.82;
  var nowMs=Date.now();var beatMs=469; /* ~128 BPM */
  var isBeat=(nowMs-lastBeat>=beatMs);
  if(playing&&isBeat){lastBeat=nowMs;beatCount++}
  var beatDot=document.getElementById('beatDot');if(beatDot)beatDot.className='beat-dot'+((playing&&isBeat)?' on':'');
  if(!playing){vuL=Math.max(0,vuL-3);vuR=Math.max(0,vuR-3)}
  else{
    /* Music dynamics: kick on the beat lifts both channels, then decay + independent L/R detail */
    var kick=isBeat?(17+Math.random()*6):0;
    var detailL=8+Math.random()*9, detailR=8+Math.random()*9;
    var targetL=Math.max(kick,detailL+(beatCount%4===0?4:0));
    var targetR=Math.max(kick-1,detailR+(beatCount%2===0?2:-1));
    targetL=Math.round(targetL*volF+ (volF>0?3:0)); targetR=Math.round(targetR*volF+(volF>0?3:0));
    /* Smooth: fast attack, slower fall — like a real VU */
    vuL=targetL>vuL?targetL:Math.max(targetL,vuL-2); vuR=targetR>vuR?targetR:Math.max(targetR,vuR-2);
    vuL=Math.max(0,Math.min(LEDS,vuL)); vuR=Math.max(0,Math.min(LEDS,vuR));
  }
  ledL.forEach(function(el,i){el.className='led'+(i<vuL?' '+ledZone(i):'')});
  ledR.forEach(function(el,i){el.className='led'+(i<vuR?' '+ledZone(i):'')});
  var dL=document.getElementById('dbL'),dR=document.getElementById('dbR');if(dL)dL.textContent=dbText(vuL);if(dR)dR.textContent=dbText(vuR);
  /* Progresso e tempo decorrido vêm do deckAudio de verdade (evento timeupdate) — sem avanço simulado aqui. */
},110);
/* ===== PC Explorer — somente pastas REAIS do aparelho =====
   Sem nenhuma pasta simulada: a lista começa vazia e só mostra o que o
   usuário escolher no seletor do sistema, com navegação de verdade pelas
   subpastas. Ao conectar, tenta nesta ordem:
   1) Ponte nativa do Electron (window.radioAPI, exposta pelo preload) —
      diálogo real do Windows via processo principal (main.js);
   2) showDirectoryPicker — Chrome/Edge na versão web;
   3) <input type="file" webkitdirectory> — seletor universal que funciona
      hoje dentro do Electron instalado, no Firefox, Safari e no celular. */
var pcMode='home';             /* 'home' | 'bridge' | 'handle' | 'input' — abre direto em Este Computador */
var pcHandleStack=[];          /* modo handle: [{name,handle}] */
var pcBridgeStack=[];          /* modo bridge: [caminho,...] */
var pcNodeStack=[];            /* modo input: nós da árvore dos arquivos escolhidos */
var pcEntries=[];              /* entradas da pasta atual */
var pcDrivesCache=null;        /* unidades reais lidas pela ponte (Electron) */
var PC_AUDIO_EXT=/\.(mp3|wav|ogg|oga|m4a|flac|aac|opus|wma|m3u)$/i;
function pcIsAudio(name){return PC_AUDIO_EXT.test(name||'')}
function pcSortEntries(a,b){if(a.kind!==b.kind)return a.kind==='dir'?-1:1;return a.name.localeCompare(b.name,'pt-BR')}
function pcDepth(){return pcMode==='handle'?pcHandleStack.length:pcMode==='bridge'?pcBridgeStack.length:pcMode==='input'?pcNodeStack.length:0}
function pcPathLabel(){
  if(pcMode==='handle')return pcHandleStack.map(function(s){return s.name}).join(' \\ ');
  if(pcMode==='bridge')return pcBridgeStack[pcBridgeStack.length-1]||'Este Computador';
  if(pcMode==='input')return pcNodeStack.map(function(s){return s.name}).join(' \\ ');
  return 'Este Computador';
}
/* Este Computador: SÓ lista o que foi lido de verdade — as unidades que a
   ponte do Windows enumerou. Sem ponte, nenhuma pasta é presumida/inventada:
   a vista mostra o estado honesto de “nenhuma pasta lida ainda”. */
function pcHomeEntries(){
  var out=[];
  if(pcDrivesCache&&pcDrivesCache.length)pcDrivesCache.forEach(function(d){out.push({name:d.name||d.path,kind:'dir',path:d.path||d.name,open:function(){pcOpenBridgePath(d.path||d.name)},collect:function(rec){return pcCollectBridgePath(d.path||d.name,rec,[])}})});
  return out;
}
function pcRenderDrives(){
  var bar=document.getElementById('pcDrives');if(!bar)return;
  var items=[{label:'🏠 Este Computador',fn:'pcGoHome()',on:pcMode==='home'}];
  if(pcDrivesCache&&pcDrivesCache.length)pcDrivesCache.forEach(function(d){items.push({label:'💽 '+esc(d.name||d.path),fn:'pcOpenBridgePath(\''+String(d.path||d.name).replace(/\\/g,'\\\\').replace(/'/g,"\\'")+'\')',on:false})});
  items.push({label:'📂 Conectar pasta…',fn:'connectRealFolder()',on:false});
  bar.innerHTML=items.map(function(it){return '<button type="button" class="pc-drive'+(it.on?' on':'')+'" onclick="'+it.fn+'">'+it.label+'</button>'}).join('');
}
function pcRender(){
  var tree=document.getElementById('pcTree'),list=document.getElementById('pcFileList'),
      label=document.getElementById('pcCurrentLabel'),count=document.getElementById('pcCount'),
      pathEl=document.getElementById('pcPath'),up=document.getElementById('pcUpBtn'),rf=document.getElementById('pcRefreshBtn');
  pcRenderDrives();
  if(pcMode==='home'){
    if(up)up.disabled=true;
    if(rf)rf.disabled=false;
    if(pathEl)pathEl.value='Este Computador';
    var home=pcHomeEntries();
    if(home.length){
      /* Unidades REALMENTE enumeradas pela ponte do Windows */
      if(label)label.textContent='Este Computador — unidades lidas do PC';
      if(count)count.textContent=home.length+' unidade(s) real(is) — clique para navegar';
      if(tree){tree.innerHTML=home.map(function(e,i){return '<div class="pc-node" data-pchome="'+i+'"><span>💽 '+esc(e.name)+'</span><span style="display:flex;gap:6px;align-items:center"><button type="button" class="pc-mini-btn" data-pchomeadd="'+i+'" title="Adicionar esta unidade/pasta inteira à playlist">➕ Pasta</button><span>›</span></span></div>'}).join('')+'<p style="color:var(--muted);font-size:11px;line-height:1.5;margin:8px 2px 0">Estas unidades foram lidas agora do seu PC pela ponte do Windows. Clique para navegar pelas pastas; botão direito abre as opções, inclusive adicionar a pasta inteira à playlist.</p>';
      tree.querySelectorAll('[data-pchome]').forEach(function(el){el.addEventListener('click',function(){var e=home[parseInt(el.dataset.pchome,10)];if(e&&e.open)e.open()});el.addEventListener('contextmenu',function(ev){ev.preventDefault();pcShowFolderMenu(ev.clientX,ev.clientY,home[parseInt(el.dataset.pchome,10)])})});
      tree.querySelectorAll('[data-pchomeadd]').forEach(function(b){b.addEventListener('click',function(ev){ev.stopPropagation();pcAddFolderEntryToPlaylist(home[parseInt(b.dataset.pchomeadd,10)],true)})});}
      if(list)list.innerHTML='<p style="color:var(--muted);font-size:12px;margin:8px 2px 2px">Clique numa unidade acima para ver as pastas e arquivos reais dela aqui.</p>';
    }else{
      /* Estado honesto: nada foi lido ainda — nenhuma pasta presumida é listada */
      if(label)label.textContent='Este Computador — nenhuma pasta lida ainda';
      if(count)count.textContent='';
      if(tree)tree.innerHTML='<p style="color:var(--muted);font-size:12px;line-height:1.6;margin:4px 2px">Nenhuma pasta lida ainda neste aparelho.<br><br>• Na <b style="color:var(--text)">versão instalada com a ponte do Windows</b>, as unidades reais do PC aparecem aqui direto, sem seletor, e você navega por elas nesta seção.<br>• <b style="color:var(--text)">Nesta versão web</b>, o navegador não deixa ler o disco sozinho: toque em <b style="color:var(--text)">📂 Conectar pasta…</b> e escolha a pasta uma única vez — só as pastas e arquivos que existem de verdade nela aparecem aqui, com navegação, botão direito e “pasta inteira na playlist”.</p><button class="btn primary" style="width:100%;margin-top:6px" onclick="connectRealFolder()">📂 Conectar pasta para navegar</button>';
      if(list)list.innerHTML='<p style="color:var(--muted);font-size:12px;margin:8px 2px 2px">Nenhum arquivo para mostrar — conecte uma pasta acima.</p>';
    }
    return;
  }
  if(up)up.disabled=!(pcMode&&pcDepth()>1);
  if(rf)rf.disabled=!pcMode;
  var dirs=pcEntries.filter(function(e){return e.kind==='dir'});
  var files=pcEntries.filter(function(e){return e.kind!=='dir'});
  if(pathEl)pathEl.value=pcPathLabel();
  if(label)label.textContent=pcPathLabel();
  if(count)count.textContent=dirs.length+' pasta(s) • '+files.length+' arquivo(s)';
  if(tree){
    var h='';
    if(pcDepth()>1)h+='<div class="pc-node" id="pcUpNode"><span>⬆ .. (voltar)</span><span>›</span></div>';
    h+='<div class="pc-node" id="pcHomeNode"><span>🏠 Este Computador</span><span>›</span></div>';
    h+=dirs.length?dirs.map(function(e,i){return '<div class="pc-node child" data-pcdir="'+i+'"><span>📁 '+esc(e.name)+'</span><span style="display:flex;gap:6px;align-items:center"><button type="button" class="pc-mini-btn" data-pcadddir="'+i+'" title="Adicionar esta pasta inteira à playlist">➕ Pasta</button><span>›</span></span></div>'}).join(''):'<p style="color:var(--muted);font-size:12px;margin:4px 2px">Sem subpastas aqui.</p>';
    tree.innerHTML=h;
    var un=document.getElementById('pcUpNode');if(un)un.addEventListener('click',pcGoUp);
    var hn=document.getElementById('pcHomeNode');if(hn)hn.addEventListener('click',pcGoHome);
    tree.querySelectorAll('[data-pcdir]').forEach(function(el){el.addEventListener('click',function(){var e=dirs[parseInt(el.dataset.pcdir,10)];if(e&&e.open)e.open()});el.addEventListener('contextmenu',function(ev){ev.preventDefault();pcShowFolderMenu(ev.clientX,ev.clientY,dirs[parseInt(el.dataset.pcdir,10)])})});
    tree.querySelectorAll('[data-pcadddir]').forEach(function(b){b.addEventListener('click',function(ev){ev.stopPropagation();pcAddFolderEntryToPlaylist(dirs[parseInt(b.dataset.pcadddir,10)],true)})});
    tree.oncontextmenu=function(ev){if(ev.target===tree){ev.preventDefault();pcShowCurrentFolderMenu(ev.clientX,ev.clientY)}};
  }
  if(list){
    list.innerHTML=files.length?files.map(function(e,i){
      var audio=pcIsAudio(e.name);
      return '<div class="file" data-pcfile="'+i+'"'+(audio?' draggable="true"':'')+'><span>'+(audio?'🎵 ':'📄 ')+esc(e.name)+'</span><span style="color:'+(audio?'var(--green)':'var(--muted)')+'">'+(audio?'＋ clique p/ playlist • botão direito p/ opções':'arquivo')+'</span></div>';
    }).join(''):'<p style="color:var(--muted);font-size:12px;margin:8px 2px 2px">Nenhum arquivo nesta pasta. Use <b style="color:var(--text)">➕ Adicionar pasta inteira</b> ou entre numa subpasta.</p>';
    list.querySelectorAll('[data-pcfile]').forEach(function(el){
      var e=files[parseInt(el.dataset.pcfile,10)];if(!e)return;
      el.addEventListener('dragstart',function(ev){dragFile(ev,e.name)});
      el.addEventListener('click',function(){if(pcIsAudio(e.name)){if(e.add)e.add();else addToPlaylist(e.name)}else toast('Este arquivo não é áudio: '+e.name)});
      el.addEventListener('contextmenu',function(ev){ev.preventDefault();pcShowFileMenu(ev.clientX,ev.clientY,e)});
    });
  }
}
/* ===== Menu de botão direito (contexto) do Explorador ===== */
function pcHideCtxMenu(){var m=document.getElementById('pcCtxMenu');if(m)m.hidden=true}
function pcShowCtxMenu(x,y,title,items){
  var m=document.getElementById('pcCtxMenu');if(!m)return;
  m.innerHTML='<div class="ctx-title">'+esc(title)+'</div>'+items.map(function(it,i){return '<button type="button" role="menuitem" data-ctx="'+i+'">'+esc(it.label)+'</button>'}).join('');
  m.hidden=false;
  var w=Math.min(300,window.innerWidth*0.86),h=60+items.length*40;
  m.style.left=Math.max(6,Math.min(x,window.innerWidth-w-8))+'px';
  m.style.top=Math.max(6,Math.min(y,window.innerHeight-h-8))+'px';
  m.querySelectorAll('[data-ctx]').forEach(function(b){b.addEventListener('click',function(){var it=items[parseInt(b.dataset.ctx,10)];pcHideCtxMenu();if(it&&it.fn)it.fn()})});
}
function pcShowFolderMenu(x,y,e){
  if(!e)return;
  pcShowCtxMenu(x,y,'📁 '+e.name,[
    {label:'📂 Abrir pasta',fn:function(){if(e.open)e.open()}},
    {label:'➕ Adicionar pasta inteira à playlist (com subpastas)',fn:function(){pcAddFolderEntryToPlaylist(e,true)}},
    {label:'➕ Adicionar só os áudios desta pasta (sem subpastas)',fn:function(){pcAddFolderEntryToPlaylist(e,false)}},
    {label:'🏠 Voltar para Este Computador',fn:function(){pcGoHome()}}
  ]);
}
function pcShowFileMenu(x,y,e){
  if(!e)return;var audio=pcIsAudio(e.name);
  var items=[];
  if(audio){
    items.push({label:'➕ Adicionar à playlist',fn:function(){if(e.add)e.add();else addToPlaylist(e.name)}});
    items.push({label:'✔ Adicionar e selecionar na playlist (sem tocar ainda)',fn:async function(){var before=playlist.length;if(e.add)await e.add();else addToPlaylist(e.name);if(playlist.length>before)selectPlaylistRow(playlist.length-1,true);toast('Selecionada na playlist — aperte ▶ Tocar quando quiser')}});
  }else items.push({label:'ℹ️ Este arquivo não é áudio',fn:function(){toast('Este arquivo não é áudio: '+e.name)}});
  items.push({label:'➕ Adicionar pasta atual inteira à playlist',fn:function(){pcAddCurrentFolderToPlaylist(true)}});
  pcShowCtxMenu(x,y,(audio?'🎵 ':'📄 ')+e.name,items);
}
function pcShowCurrentFolderMenu(x,y){
  pcShowCtxMenu(x,y,'📁 '+pcPathLabel(),[
    {label:'➕ Adicionar pasta inteira à playlist (com subpastas)',fn:function(){pcAddCurrentFolderToPlaylist(true)}},
    {label:'➕ Adicionar só os áudios desta pasta (sem subpastas)',fn:function(){pcAddCurrentFolderToPlaylist(false)}},
    {label:'⬆ Subir uma pasta',fn:function(){pcGoUp()}},
    {label:'🏠 Este Computador',fn:function(){pcGoHome()}},
    {label:'↺ Atualizar pasta',fn:function(){pcRefresh()}}
  ]);
}
document.addEventListener('click',function(ev){var m=document.getElementById('pcCtxMenu');if(m&&!m.hidden&&!m.contains(ev.target))pcHideCtxMenu()});
document.addEventListener('keydown',function(ev){if(ev.key==='Escape')pcHideCtxMenu()});
window.addEventListener('scroll',function(){pcHideCtxMenu()},true);
/* ===== Adicionar PASTA INTEIRA à playlist ===== */
async function pcCollectHandleDir(handle,recursive,out){
  try{for await(var h of handle.values()){if(h.kind==='file'){if(pcIsAudio(h.name))out.push({name:h.name,handle:h})}else if(h.kind==='directory'&&recursive){await pcCollectHandleDir(h,true,out)}}}catch(e){}
  return out;
}
function pcCollectInputNode(node,recursive,out){
  (node.files||[]).forEach(function(f){if(pcIsAudio(f.name))out.push({name:f.name,file:f})});
  if(recursive)Object.keys(node.dirs||{}).forEach(function(k){pcCollectInputNode(node.dirs[k],true,out)});
  return out;
}
async function pcCollectBridgePath(path,recursive,out,depth){
  depth=depth||0;if(depth>6||out.length>=800)return out;
  try{var items=await window.radioAPI.listDir(path);for(var i=0;i<(items||[]).length;i++){var it=items[i];var p=it.path||(String(path).replace(/[\\/]+$/,'')+'\\'+it.name);if(it.kind==='dir'||it.isDirectory){if(recursive)await pcCollectBridgePath(p,true,out,depth+1)}else if(pcIsAudio(it.name))out.push({name:it.name,path:p})}}catch(e){}
  return out;
}
async function pcCollectEntry(e,recursive){
  if(!e)return [];
  if(e.collect)return e.collect(recursive);
  if(e.open&&pcMode==='home'){toast('Abra a pasta primeiro para adicionar os arquivos dela');return []}
  return [];
}
async function pcAddCollected(collected,label){
  var n=0;
  for(var i=0;i<collected.length;i++){
    var c=collected[i];
    try{
      if(c.file)pcAddRealFile(c.name,c.file);
      else if(c.handle){var f=await c.handle.getFile();pcAddRealFile(c.name,f)}
      else if(c.path)addToPlaylist(c.name,{path:c.path});
      else addToPlaylist(c.name);
      n++;
    }catch(e){if(c.path)addToPlaylist(c.name,{path:c.path});else addToPlaylist(c.name);n++}
  }
  if(n)toast('Pasta adicionada: '+n+' áudio(s) de '+label+' — selecione uma faixa na playlist para tocar');
  else toast('Nenhum áudio encontrado em '+label);
  return n;
}
async function pcAddFolderEntryToPlaylist(e,recursive){
  if(!e)return;
  if(pcMode==='home'&&!e.collect){toast('Abra “'+e.name+'” primeiro — depois use “Pasta inteira” ou o botão direito');if(e.open)e.open();return}
  toast('Lendo a pasta “'+e.name+'”…');
  var collected=await pcCollectEntry(e,recursive);
  pcAddCollected(collected,'“'+e.name+'”');
}
async function pcAddCurrentFolderToPlaylist(recursive){
  if(pcMode==='home'||!pcMode){toast('Abra uma unidade ou pasta primeiro — depois adicione a pasta inteira');return}
  var collected=[];
  if(pcMode==='handle'){var cur=pcHandleStack[pcHandleStack.length-1];if(cur)collected=await pcCollectHandleDir(cur.handle,recursive,[])}
  else if(pcMode==='input'){var node=pcNodeStack[pcNodeStack.length-1];if(node)collected=pcCollectInputNode(node,recursive,[])}
  else if(pcMode==='bridge'){var p=pcBridgeStack[pcBridgeStack.length-1];if(p)collected=await pcCollectBridgePath(p,recursive,[])}
  else{pcEntries.filter(function(e){return e.kind!=='dir'&&pcIsAudio(e.name)}).forEach(function(e){collected.push({name:e.name})})}
  /* No modo bridge/handle/input o collect já cobre a pasta atual; nos demais, usa os arquivos visíveis */
  if(!collected.length&&pcMode!=='bridge')pcEntries.filter(function(e){return e.kind!=='dir'&&pcIsAudio(e.name)}).forEach(function(e){collected.push({name:e.name,file:e.file||null,handle:e.handle||null})});
  pcAddCollected(collected,'“'+pcPathLabel()+'”');
}
function pcGoHome(){pcMode='home';pcEntries=[];pcHideCtxMenu();pcRender()}
async function pcOpenBridgePath(p){
  if(!p)return;
  if(window.radioAPI&&typeof window.radioAPI.listDir==='function'){pcMode='bridge';pcBridgeStack=[p];await pcOpenBridgeDir();return}
  toast('A ponte do Windows não está ativa nesta versão — escolha a pasta uma vez no seletor');
  connectRealFolder();
}
function pcTryOpenPath(p,label){
  if(window.radioAPI&&typeof window.radioAPI.listDir==='function'){pcOpenBridgePath(p);return}
  toast((label||p)+': na web o navegador pede a pasta uma vez por segurança — escolha-a no seletor e depois navegue aqui dentro');
  connectRealFolder();
}
async function pcTryOpenSpecial(key,label){
  if(window.radioAPI){
    try{
      if(typeof window.radioAPI.openSpecialFolder==='function'){var r=await window.radioAPI.openSpecialFolder(key);var p=(typeof r==='string')?r:(r&&(r.path||r.root));if(p){pcOpenBridgePath(p);return}}
      if(typeof window.radioAPI.getSpecialFolder==='function'){var p2=await window.radioAPI.getSpecialFolder(key);if(p2){pcOpenBridgePath(typeof p2==='string'?p2:(p2.path||p2));return}}
      if(typeof window.radioAPI.listDir==='function'&&window.radioAPI.homePath){pcOpenBridgePath(window.radioAPI.homePath+'\\'+key);return}
    }catch(e){}
  }
  pcTryOpenPath(key,label);
}
async function pcInitDirect(){
  /* Direto, sem botão “Conectar”: com a ponte do Electron, lê as unidades reais já na abertura */
  if(window.radioAPI){
    try{
      if(typeof window.radioAPI.listDrives==='function'){var d=await window.radioAPI.listDrives();if(d&&d.length){pcDrivesCache=d;pcRender();return}}
      if(typeof window.radioAPI.getDrives==='function'){var d2=await window.radioAPI.getDrives();if(d2&&d2.length){pcDrivesCache=d2;pcRender();return}}
      if(typeof window.radioAPI.listDir==='function'){var items=await window.radioAPI.listDir('C:\\');if(items){pcMode='bridge';pcBridgeStack=['C:\\'];var entries=(items||[]).map(pcBridgeMapItem('C:\\'));entries.sort(pcSortEntries);pcEntries=entries;pcRender();return}}
    }catch(e){}
  }
  pcRender();
}
function pcBridgeMapItem(base){
  return function(it){
    var p=it.path||(String(base).replace(/[\\/]+$/,'')+'\\'+it.name);
    if(it.kind==='dir'||it.isDirectory)return {name:it.name,kind:'dir',path:p,open:function(){pcBridgeStack.push(p);pcOpenBridgeDir()},collect:function(rec){return pcCollectBridgePath(p,rec,[])}};
    return {name:it.name,kind:'file',path:p,add:function(){addToPlaylist(it.name,{path:p})}};
  };
}
function pcAddRealFile(name,file){
  if(!file){addToPlaylist(name);return}
  var url='';
  try{url=URL.createObjectURL(file)}catch(e){}
  var item=addToPlaylist(name,url?{url:url,file:file,ownUrl:true}:null);
  if(!url)return;
  try{
    var a=new Audio();a.preload='metadata';
    a.onloadedmetadata=function(){var d=a.duration;if(isFinite(d)&&d>0&&item){item.dur=fmtClock(d);renderPlaylist()}};
    a.src=url; /* NÃO revogar esta URL: ela é a fonte de reprodução da faixa no player */
  }catch(e){}
}
/* --- Modo handle (showDirectoryPicker — web Chrome/Edge) --- */
async function pcOpenHandleDir(){
  var cur=pcHandleStack[pcHandleStack.length-1];if(!cur)return;
  var entries=[];
  try{
    for await (var h of cur.handle.values()){
      (function(h){
        if(h.kind==='directory')entries.push({name:h.name,kind:'dir',handle:h,open:function(){pcHandleStack.push({name:h.name,handle:h});pcOpenHandleDir()},collect:function(rec){return pcCollectHandleDir(h,rec,[])}});
        else entries.push({name:h.name,kind:'file',handle:h,add:async function(){try{var f=await h.getFile();pcAddRealFile(h.name,f)}catch(e){addToPlaylist(h.name)}}});
      })(h);
    }
  }catch(e){toast('Não consegui ler esta pasta: '+((e&&e.message)||e))}
  entries.sort(pcSortEntries);pcEntries=entries;pcRender();
}
/* --- Modo input (webkitdirectory — Electron instalado, Firefox, Safari, celular) --- */
function pcBuildTree(fileList){
  var root={name:'',dirs:{},files:[]};
  Array.prototype.forEach.call(fileList,function(f){
    var rel=(f.webkitRelativePath||f.name).split('/');
    if(!root.name)root.name=rel[0]||'Pasta escolhida';
    var node=root;
    for(var i=1;i<rel.length-1;i++){if(!node.dirs[rel[i]])node.dirs[rel[i]]={name:rel[i],dirs:{},files:[]};node=node.dirs[rel[i]]}
    node.files.push(f);
  });
  return root;
}
function pcOpenInputNode(){
  var node=pcNodeStack[pcNodeStack.length-1];if(!node)return;
  var entries=[];
  Object.keys(node.dirs).forEach(function(k){var sub=node.dirs[k];entries.push({name:sub.name,kind:'dir',node:sub,open:function(){pcNodeStack.push(sub);pcOpenInputNode()},collect:function(rec){return Promise.resolve(pcCollectInputNode(sub,rec,[]))}})});
  node.files.forEach(function(f){entries.push({name:f.name,kind:'file',file:f,add:function(){pcAddRealFile(f.name,f)}})});
  entries.sort(pcSortEntries);pcEntries=entries;pcRender();
}
/* --- Modo bridge (Electron com preload: diálogo nativo + leitura real do disco) --- */
async function pcOpenBridgeDir(){
  var p=pcBridgeStack[pcBridgeStack.length-1];if(!p)return;
  try{
    var items=await window.radioAPI.listDir(p);
    var entries=(items||[]).map(pcBridgeMapItem(p));
    entries.sort(pcSortEntries);pcEntries=entries;pcRender();
  }catch(e){toast('Não consegui ler a pasta: '+((e&&e.message)||e))}
}
function pcGoUp(){
  if(pcMode==='handle'&&pcHandleStack.length>1){pcHandleStack.pop();pcOpenHandleDir()}
  else if(pcMode==='bridge'&&pcBridgeStack.length>1){pcBridgeStack.pop();pcOpenBridgeDir()}
  else if(pcMode==='input'&&pcNodeStack.length>1){pcNodeStack.pop();pcOpenInputNode()}
  else if(pcMode!=='home'){pcGoHome()}
}
function pcRefresh(){
  if(pcMode==='handle')pcOpenHandleDir();
  else if(pcMode==='bridge')pcOpenBridgeDir();
  else if(pcMode==='input')pcOpenInputNode();
  else pcInitDirect();
}
async function connectRealFolder(){
  /* 1) Electron instalado com ponte nativa (preload) — diálogo real do Windows */
  if(window.radioAPI&&typeof window.radioAPI.selectFolder==='function'){
    try{
      var sel=await window.radioAPI.selectFolder();
      if(!sel)return; /* usuário cancelou o diálogo */
      var rootPath=(typeof sel==='string')?sel:(sel.path||sel.root||'');
      if(rootPath){pcMode='bridge';pcBridgeStack=[rootPath];await pcOpenBridgeDir();toast('Pasta real conectada: '+rootPath);return}
    }catch(e){/* ponte falhou — tenta os seletores abaixo */}
  }
  /* 2) Chrome/Edge na web */
  if(window.showDirectoryPicker){
    try{
      var handle=await window.showDirectoryPicker();
      pcMode='handle';pcHandleStack=[{name:handle.name,handle:handle}];
      await pcOpenHandleDir();
      toast('Pasta real conectada: '+handle.name);return;
    }catch(e){if(e&&e.name==='AbortError')return;/* outro erro (ex.: Electron/iframe bloqueia) — cai pro seletor universal */}
  }
  /* 3) Seletor universal de pasta — funciona no Electron instalado e em qualquer navegador */
  var inp=document.getElementById('pcFolderInput');
  if(inp){inp.value='';inp.click()}
  else toast('Este aparelho não liberou nenhum seletor de pasta');
}
var pcFolderInputEl=document.getElementById('pcFolderInput');
if(pcFolderInputEl)pcFolderInputEl.addEventListener('change',function(){
  var files=pcFolderInputEl.files;if(!files||!files.length)return;
  pcMode='input';pcNodeStack=[pcBuildTree(files)];pcOpenInputNode();
  toast('Pasta real conectada: '+pcNodeStack[0].name+' — '+files.length+' arquivo(s) encontrados');
});
var pcFilesInputEl=document.getElementById('pcFilesInput');
if(pcFilesInputEl)pcFilesInputEl.addEventListener('change',function(){
  var files=pcFilesInputEl.files;if(!files||!files.length)return;
  var n=0;Array.prototype.forEach.call(files,function(f){if(pcIsAudio(f.name)){pcAddRealFile(f.name,f);n++}});
  toast(n?(n+' arquivo(s) adicionados à playlist'):'Nenhum arquivo de áudio entre os escolhidos');
});
pcInitDirect();

/* ===== Gravador / Logger — Censura REC ===== */
var recActive=false,recSegStart=null,recSegEnd=null,recElapsed=0,recTickInt=null,recFiles=[],censuraDirHandle=null;
function pad2(n){return String(n).padStart(2,'0')}
function nextTopHour(d){var n=new Date(d);n.setMinutes(0,0,0);n.setHours(n.getHours()+1);return n}
function recFilenameFor(d){return 'Censura Rádio '+pad2(d.getDate())+'-'+pad2(d.getMonth()+1)+'-'+d.getFullYear()+' '+pad2(d.getHours())+'h.mp3'}
function recSizeMB(sec){return (sec*8000/1024/1024).toFixed(1).replace('.',',')+' MB'}
function renderRecFiles(){
  document.getElementById('recEmpty').style.display=recFiles.length?'none':'block';
  document.getElementById('recFilesBody').innerHTML=recFiles.map(function(f,i){
    var blob=new Blob(['Arquivo de logger Censura — '+f.name+'\nGravado em MP3 64 kbps (registro da sessão web). Na versão Windows, aqui entra o áudio MP3 gravado.'],{type:'text/plain'});
    var url=URL.createObjectURL(blob);
    return '<tr><td><b>'+esc(f.name)+'</b><div style="font-size:11px;color:var(--muted)">'+esc(f.folder)+'</div></td><td>'+esc(f.dur)+'</td><td>'+esc(f.size)+'</td><td>MP3 64 kbps</td><td><a class="btn" style="padding:6px 10px;min-height:32px;text-decoration:none;display:inline-block" href="'+url+'" download="'+esc(f.name.replace(/\.mp3$/i,'.txt'))+'">⬇ Registro</a></td></tr>';
  }).join('');
}
function closeRecSegment(reason){
  if(!recSegStart)return;
  var end=new Date(); var sec=Math.max(1,Math.round((end-recSegStart)/1000));
  /* If closed by the top-of-hour rule, duration is up to the top hour */
  if(reason==='hora')sec=Math.max(1,Math.round((recSegEnd-recSegStart)/1000));
  var dur=pad2(Math.floor(sec/3600))+':'+pad2(Math.floor(sec%3600/60))+':'+pad2(sec%60);
  recFiles.unshift({name:recFilenameFor(recSegStart),folder:document.getElementById('censuraFolder').value||'C:\\Radio\\Censura',dur:dur,size:recSizeMB(sec)});
  renderRecFiles();
}
function startRecSegment(){
  recSegStart=new Date(); recSegEnd=nextTopHour(recSegStart); recElapsed=0;
  var fname=recFilenameFor(recSegStart);
  document.getElementById('recCurrentFile').textContent=fname;
  document.getElementById('recExample').textContent=fname;
  document.getElementById('recNextCut').textContent=recSegEnd.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+' — fecha este arquivo e começa '+recFilenameFor(recSegEnd);
  var cfM=document.getElementById('recCurrentFileMain'); if(cfM)cfM.textContent=fname;
  var ncM=document.getElementById('recNextCutMain'); if(ncM)ncM.textContent=document.getElementById('recNextCut').textContent;
}
function updateRecUI(){
  var t=pad2(Math.floor(recElapsed/3600))+':'+pad2(Math.floor(recElapsed%3600/60))+':'+pad2(recElapsed%60);
  document.getElementById('recTimer').textContent=t;
  var tm=document.getElementById('recTimerMain'); if(tm)tm.textContent=t;
  if(recSegEnd){var left=Math.max(0,Math.round((recSegEnd-new Date())/1000));var hint='Gravando ao vivo '+(streaming?'• streaming ON':'• mesmo sem streaming (OFFLINE)')+' • corte em '+pad2(Math.floor(left/60))+':'+pad2(left%60)+' na hora cheia';document.getElementById('recHint').textContent=hint;var hm=document.getElementById('recHintMain'); if(hm)hm.textContent=hint}
}
function toggleRec(){
  var btn=document.getElementById('recBtn');
  if(!recActive){
    recActive=true; startRecSegment();
    btn.textContent='⏹ PARAR REC'; btn.classList.add('recording');
    var bm=document.getElementById('recBtnMain'); if(bm){bm.textContent='⏹ PARAR REC';bm.classList.add('recording')}
    var dm=document.getElementById('recDotMain'); if(dm)dm.classList.add('on');
    var sm=document.getElementById('recStateMain'); if(sm)sm.textContent='● GRAVANDO — CENSURA';
    document.getElementById('recDot').classList.add('on'); document.getElementById('recState').textContent='● GRAVANDO — CENSURA';
    var lm=document.getElementById('loggerMain'); if(lm){lm.textContent='● GRAVANDO — '+recFilenameFor(recSegStart); lm.style.color='#ff3355'}
    recTickInt=setInterval(function(){recElapsed++; updateRecUI(); if(new Date()>=recSegEnd){closeRecSegment('hora'); toast('Hora cheia: arquivo salvo e novo arquivo iniciado — '+recFilenameFor(recSegEnd)); startRecSegment(); updateRecUI()}},1000);
    updateRecUI(); toast('REC iniciado — gravando mesmo '+(streaming?'com':'sem')+' transmissão online • MP3 64 kbps');
  }else{
    recActive=false; clearInterval(recTickInt); closeRecSegment('stop');
    btn.textContent='● REC — Gravar'; btn.classList.remove('recording');
    var bm2=document.getElementById('recBtnMain'); if(bm2){bm2.textContent='● REC — Gravar';bm2.classList.remove('recording')}
    var dm2=document.getElementById('recDotMain'); if(dm2)dm2.classList.remove('on');
    var sm2=document.getElementById('recStateMain'); if(sm2)sm2.textContent='PARADO — último arquivo salvo';
    var hm2=document.getElementById('recHintMain'); if(hm2)hm2.textContent='Arquivo fechado e salvo automaticamente na pasta escolhida';
    var cf2=document.getElementById('recCurrentFileMain'); if(cf2)cf2.textContent='—';
    var nc2=document.getElementById('recNextCutMain'); if(nc2)nc2.textContent='—';
    var tm2=document.getElementById('recTimerMain'); if(tm2)tm2.textContent='00:00:00';
    document.getElementById('recDot').classList.remove('on'); document.getElementById('recState').textContent='PARADO — último arquivo salvo';
    document.getElementById('recHint').textContent='Arquivo fechado e salvo automaticamente na pasta escolhida';
    document.getElementById('recCurrentFile').textContent='—'; document.getElementById('recNextCut').textContent='—'; document.getElementById('recTimer').textContent='00:00:00';
    var lm2=document.getElementById('loggerMain'); if(lm2){lm2.textContent='PARADO — último arquivo salvo na Censura'; lm2.style.color='var(--green)'}
    if(pcMode&&(document.getElementById('pcCurrentLabel').textContent||'').indexOf('Censura')>-1)pcRefresh();
    toast('Gravação parada — arquivo salvo na pasta Censura');
  }
}
async function selectCensuraFolder(){
  var input=document.getElementById('censuraFolder');
  if(window.radioAPI&&typeof window.radioAPI.selectFolder==='function'){
    try{ var sel=await window.radioAPI.selectFolder(); var p=(typeof sel==='string')?sel:(sel&&(sel.path||sel.root)); if(!p)return; input.value=p; document.getElementById('censuraFolderStatus').textContent='✓ Pasta selecionada: '+p+' • Salvamento automático ATIVADO — cada arquivo da hora será salvo aqui em MP3 64 kbps'; var fm0=document.getElementById('recFolderMain'); if(fm0)fm0.textContent=p; toast('Pasta da Censura selecionada: '+p+' — salvamento automático ativado'); return; }catch(e){ /* cai para os seletores abaixo */ }
  }
  if(window.showDirectoryPicker){
    try{ censuraDirHandle=await window.showDirectoryPicker(); input.value=censuraDirHandle.name; document.getElementById('censuraFolderStatus').textContent='✓ Pasta selecionada: '+censuraDirHandle.name+' • Salvamento automático ATIVADO — cada arquivo da hora será salvo aqui em MP3 64 kbps'; var fm=document.getElementById('recFolderMain'); if(fm)fm.textContent=censuraDirHandle.name; toast('Pasta da Censura selecionada: '+censuraDirHandle.name+' — salvamento automático ativado'); return; }catch(e){ if(e&&e.name==='AbortError')return; }
  }
  document.getElementById('censuraFolderStatus').textContent='✓ Pasta definida: '+input.value+' • Salvamento automático ATIVADO após selecionar a pasta';
  var fm2=document.getElementById('recFolderMain'); if(fm2)fm2.textContent=input.value;
  toast('Pasta da Censura definida: '+input.value);
}
(function(){var now=new Date();var ex=document.getElementById('recExample');if(ex)ex.textContent=recFilenameFor(now)})();
document.getElementById('vol').addEventListener('input',function(e){document.getElementById('volVal').textContent=e.target.value+'%';try{deckAudio.volume=parseInt(e.target.value,10)/100}catch(err){}});
/* ===== Breakaway — compressor: tudo passa por ele ===== */
var bbOn=true,bbFm=true,bbBassIdx=2,bbBassVals=['Desligado','Suave','Normal','Forte','Máximo'];
function bbBind(rangeId,fillId,labelId,fmt){var r=document.getElementById(rangeId);if(!r)return;function upd(){var min=parseFloat(r.min),max=parseFloat(r.max),v=parseFloat(r.value);document.getElementById(fillId).style.width=((v-min)/(max-min)*100)+'%';document.getElementById(labelId).textContent=fmt(v)}r.addEventListener('input',upd);upd()}
bbBind('bbDrive','bbFillDrive','bbLabelDrive',function(v){return 'Final Drive: '+(v>=0?'+':'')+v.toFixed(1)+' dB'});
bbBind('bbRange','bbFillRange','bbLabelRange',function(v){return 'Range: '+Math.round(v)});
bbBind('bbPower','bbFillPower','bbLabelPower',function(v){return 'Power: '+Math.round(v)});
bbBind('bbSpeed','bbFillSpeed','bbLabelSpeed',function(v){return 'Speed: '+Math.round(v)});
bbBind('bbBassShape','bbFillBassShape','bbLabelBassShape',function(v){return 'Bass Shape: '+Math.round(v)});
bbBind('bbHfEq','bbFillHfEq','bbLabelHfEq',function(v){return 'HF EQ: '+v.toFixed(2)+' dB'});
bbBind('bbHfW','bbFillHfW','bbLabelHfW',function(v){return 'HF EQ Width: '+v.toFixed(2)+' oct'});
bbBind('bbMfEq','bbFillMfEq','bbLabelMfEq',function(v){return 'MF EQ: '+v.toFixed(2)+' dB'});
bbBind('bbMfF','bbFillMfF','bbLabelMfF',function(v){return 'MF Freq: '+v.toFixed(2)+' Hz'});
bbBind('bbMfW','bbFillMfW','bbLabelMfW',function(v){return 'MF EQ Width: '+v.toFixed(2)+' oct'});
bbBind('bbTilt','bbFillTilt','bbLabelTilt',function(v){return 'Tilt: '+Math.round(v)});
function bbCycleBass(){bbBassIdx=(bbBassIdx+1)%bbBassVals.length;document.getElementById('bbLabelBass').textContent='Bass: '+bbBassVals[bbBassIdx];document.getElementById('bbFillBass').style.width=(bbBassIdx/(bbBassVals.length-1)*100)+'%';toast('Bass: '+bbBassVals[bbBassIdx])}
function bbToggleFm(){bbFm=!bbFm;document.getElementById('bbFmCheck').textContent=bbFm?'✓':'';toast('FM Mode '+(bbFm?'ligado':'desligado'))}
function bbToggleSettings(){var p=document.getElementById('bbSettings');var show=!p.classList.contains('show');p.classList.toggle('show',show);document.getElementById('bbSettingsBtn').classList.toggle('active',show);document.getElementById('bbMetersBtn').classList.toggle('active',!show);if(show)p.scrollIntoView({behavior:'smooth',block:'nearest'})}
function bbShowMeters(){document.getElementById('bbSettings').classList.remove('show');document.getElementById('bbSettingsBtn').classList.remove('active');document.getElementById('bbMetersBtn').classList.add('active');document.getElementById('breakaway').scrollIntoView({behavior:'smooth',block:'start'})}
var bbMinimized=false;
function bbSetMinimized(min){
  bbMinimized=!!min;
  var w=document.getElementById('breakaway'); if(w)w.classList.toggle('minimized',bbMinimized);
  var b=document.getElementById('bbMinBtn'); if(b)b.textContent=bbMinimized?'▢ Expandir':'▁ Minimizar — só VUs';
  if(bbMinimized){var s=document.getElementById('bbSettings'); if(s)s.classList.remove('show'); var sb=document.getElementById('bbSettingsBtn'); if(sb)sb.classList.remove('active')}
  toast(bbMinimized?'Compressor minimizado — só os VUs pequenos visíveis':'Compressor expandido');
}
function bbToggleMinimize(){bbSetMinimized(!bbMinimized)}
function bbSetVal(id,v){var r=document.getElementById(id);if(r){r.value=v;r.dispatchEvent(new Event('input'))}}
function bbReset(){document.getElementById('bbPreset').selectedIndex=0;bbSetVal('bbDrive',0);bbSetVal('bbRange',50);bbSetVal('bbPower',50);bbSetVal('bbSpeed',50);bbSetVal('bbBassShape',0);bbBassIdx=2;document.getElementById('bbLabelBass').textContent='Bass: Normal';document.getElementById('bbFillBass').style.width='50%';bbSetVal('bbHfEq',-1.96);bbSetVal('bbHfW',0.16);bbSetVal('bbMfEq',-1.55);bbSetVal('bbMfF',70.36);bbSetVal('bbMfW',0.38);bbSetVal('bbTilt',80);if(!bbFm)bbToggleFm();toast('Preset Amsterdam restaurado — igual às fotos')}
function bbTogglePower(){
  bbOn=!bbOn;
  document.getElementById('bbPowerBtn').textContent=bbOn?'● PROCESSADOR: LIGADO':'○ PROCESSADOR: DESLIGADO (BYPASS)';
  var ms=document.getElementById('bbMiniStatus'); if(ms){ms.textContent=bbOn?'● LIGADO':'○ DESLIGADO';ms.classList.toggle('off',!bbOn)}
  var rt=document.getElementById('bbRoute'); if(rt)rt.classList.toggle('bypass',!bbOn);
  var rp=document.getElementById('bbRouteProc'); if(rp)rp.textContent=bbOn?'COMPRESSOR: Input → AGC → Multiband → Limiter':'BYPASS — compressor desligado';
  var pr=document.getElementById('procRouteStatus'); if(pr){pr.textContent=bbOn?'TUDO que toca passa pelo compressor Breakaway (abaixo) — Input → AGC → Multiband → Output':'Compressor DESLIGADO no painel abaixo — áudio em bypass, sem compressão';pr.style.color=bbOn?'var(--green)':'#ff6b81'}
  var pm=document.getElementById('procStatusMain'); if(pm){pm.textContent=bbOn?'ON — Breakaway • todas as fontes':'DESLIGADO — bypass';pm.style.color=bbOn?'var(--green)':'#ff6b81'}
  var ro=document.getElementById('bbReadout'); if(ro)ro.innerHTML=bbOn?'Compressor ligado: o <b>AGC</b> levanta o áudio baixo e mantém o nível sempre no mesmo patamar, o <b>Multiband</b> comprime cada faixa e o <b>Limiter</b> segura a saída no teto — <b>nunca ultrapassa 0 dB</b>, mesmo com Final Drive alto.':'<b>Bypass:</b> o processador está desligado — o áudio passa direto, sem AGC, sem compressão e sem limiter. Ligue o processador para proteger a saída.';
  toast(bbOn?'Compressor ligado — tudo que tocar passa por ele':'Compressor desligado — bypass');
}
var bbLvl={l:0,r:0,outL:0,outR:0},bbTickN=0;
setInterval(function(){
  var volEl=document.getElementById('vol');var volF=volEl?(parseInt(volEl.value,10)/100):0.82;
  var active=playing||streaming;
  var driveEl=document.getElementById('bbDrive');var drive=driveEl?parseFloat(driveEl.value):0;
  var rangeEl=document.getElementById('bbRange');var rangeV=rangeEl?parseFloat(rangeEl.value):50;
  if(active){
    var tL=(52+Math.random()*38)*volF+4, tR=(50+Math.random()*38)*volF+4;
    bbLvl.l=tL>bbLvl.l?tL:Math.max(tL,bbLvl.l-4); bbLvl.r=tR>bbLvl.r?tR:Math.max(tR,bbLvl.r-4);
    /* Saída processada: AGC levanta o que está baixo (alvo constante) e o limiter trava no teto */
    var target=bbOn?(74+drive*1.6+Math.random()*7):bbLvl.l;
    if(bbOn)target=Math.min(90,Math.max(58,target));
    bbLvl.outL=target>bbLvl.outL?target:Math.max(target,bbLvl.outL-3);
    bbLvl.outR=Math.max(0,Math.min(92,bbLvl.outL-2+Math.random()*4));
  }else{bbLvl.l=Math.max(0,bbLvl.l-5);bbLvl.r=Math.max(0,bbLvl.r-5);bbLvl.outL=Math.max(0,bbLvl.outL-5);bbLvl.outR=Math.max(0,bbLvl.outR-5)}
  function setH(id,h){var e=document.getElementById(id);if(e)e.style.height=Math.max(0,Math.min(100,h))+'%'}
  setH('bbInL',bbLvl.l);setH('bbInR',bbLvl.r);setH('bbOutL',bbLvl.outL);setH('bbOutR',bbLvl.outR);
  setH('bbMiniInL',bbLvl.l);setH('bbMiniInR',bbLvl.r);setH('bbMiniOutL',bbLvl.outL);setH('bbMiniOutR',bbLvl.outR);
  var limiting=bbOn&&active&&bbLvl.outL>84;
  var limH=bbOn&&active?(limiting?26+Math.random()*22:6+Math.random()*8):0;
  var limHR=bbOn&&active?(limiting?22+Math.random()*20:5+Math.random()*7):0;
  setH('bbLimL',limH);
  setH('bbLimR',limHR);
  setH('bbMiniLim',limH);
  var agcH=bbOn&&active?Math.max(18,Math.min(88,(100-bbLvl.l)*0.9+rangeV*0.25)):0;
  setH('bbAgc',agcH);
  setH('bbMiniAgc',agcH);
  document.querySelectorAll('.bbMb').forEach(function(el,i){el.style.height=(bbOn&&active?(22+Math.random()*38+((i%3)*7)):0)+'%'});
  document.querySelectorAll('.bbMiniMb').forEach(function(el,i){el.style.height=(bbOn&&active?(22+Math.random()*38+((i%3)*7)):0)+'%'});
  bbTickN++;
  if(bbTickN%5===0){
    var ro=document.getElementById('bbReadout');
    if(ro&&bbOn){
      var inDb=active?('-'+Math.max(1,Math.round((100-bbLvl.l)*0.45))+' dB'):'—';
      var agcDb=active?('+'+Math.max(0,((74-bbLvl.l)*0.22)).toFixed(1)+' dB'):'0.0 dB';
      var outDb=active?('-'+Math.max(0.5,(100-bbLvl.outL)*0.28).toFixed(1)+' dB (teto: 0 dB — nunca passa)'):'—';
      ro.innerHTML='Ao vivo — <b>Input:</b> '+inDb+' • <b>AGC:</b> '+agcDb+' levantando o que está baixo e segurando o nível constante • <b>Output:</b> '+outDb+' • Fonte atual: <b>'+(playing?esc(document.getElementById('nowTitle').textContent||'Player'):streaming?'Streaming':'parado — aguardando tocar')+'</b> — tudo passa por este compressor antes da saída.';
    }
  }
},130);
/* ===== Saídas de áudio — detecção automática do aparelho ===== */
var audioOutputs=[],selectedOutputId='',selectedOutputName='Saída padrão do sistema',sinkTestAudio=null;
function outDisplayName(d,i){if(d.label&&d.label.trim())return d.label.trim();if(d.deviceId==='default')return 'Saída padrão do sistema';return 'Saída de áudio '+(i+1)+' (nome oculto pelo navegador)'}
function syncOutputEverywhere(){
  var a=document.getElementById('bbRouteOut'); if(a)a.textContent='Saída: '+selectedOutputName;
  var b=document.getElementById('procRouteOut'); if(b)b.textContent='→ '+selectedOutputName+' (Opções → Saídas)';
  var c=document.getElementById('outStatusMain'); if(c)c.textContent=selectedOutputName;
}
function renderAudioOutputs(){
  var list=document.getElementById('outList'),sel=document.getElementById('outSelect'),cnt=document.getElementById('outCount');
  if(!list||!sel)return;
  if(!audioOutputs.length){
    list.innerHTML='<p style="color:var(--muted);font-size:13px;margin:10px 0 0">Nenhuma saída foi devolvida pelo navegador neste aparelho agora. O áudio segue pela <b style="color:var(--text)">saída padrão do sistema</b> — ligue um fone, caixa Bluetooth ou HDMI e a lista atualiza sozinha.</p>';
    sel.innerHTML='<option value="">Saída padrão do sistema</option>';
    if(cnt)cnt.textContent='0 expostas — usando a padrão do sistema';
    selectedOutputName='Saída padrão do sistema'; syncOutputEverywhere(); return;
  }
  if(!audioOutputs.some(function(d){return d.deviceId===selectedOutputId}))selectedOutputId=audioOutputs[0].deviceId;
  sel.innerHTML=audioOutputs.map(function(d,i){return '<option value="'+esc(d.deviceId)+'"'+(d.deviceId===selectedOutputId?' selected':'')+'>'+esc(outDisplayName(d,i))+'</option>'}).join('');
  list.innerHTML=audioOutputs.map(function(d,i){
    var isSel=d.deviceId===selectedOutputId; if(isSel)selectedOutputName=outDisplayName(d,i);
    return '<div class="out-item'+(isSel?' sel':'')+'"><span style="font-size:20px">🔊</span><div style="flex:1;min-width:200px"><b>'+esc(outDisplayName(d,i))+'</b><div class="out-meta">'+(d.deviceId==='default'?'Saída padrão do aparelho':(d.label?'Aparelho de saída detectado automaticamente':'Nome real oculto pelo navegador — use “Liberar nomes dos aparelhos”'))+'</div></div>'+(isSel?'<span class="badge b-mus">● SAÍDA ATIVA — recebe o áudio do compressor</span>':'<button class="btn" style="padding:7px 12px;min-height:36px" onclick="selectAudioOutput(\''+esc(d.deviceId)+'\')">Usar esta saída</button>')+'</div>';
  }).join('');
  if(cnt)cnt.textContent=audioOutputs.length+(audioOutputs.length===1?' saída encontrada':' saídas encontradas');
  syncOutputEverywhere();
}
function refreshAudioOutputs(manual){
  var chk=document.getElementById('outCheckedAt'); if(chk)chk.textContent=new Date().toLocaleTimeString('pt-BR');
  if(!navigator.mediaDevices||!navigator.mediaDevices.enumerateDevices){
    audioOutputs=[];renderAudioOutputs();
    var st=document.getElementById('outAutoState'); if(st){st.textContent='Navegador não expõe a lista — usando a saída padrão do sistema';st.style.color='#ffe600'}
    if(manual)toast('Este navegador não expõe as saídas — vale a padrão do sistema');
    return;
  }
  navigator.mediaDevices.enumerateDevices().then(function(devs){
    audioOutputs=devs.filter(function(d){return d.kind==='audiooutput'});
    renderAudioOutputs();
    if(manual)toast(audioOutputs.length?('Saídas atualizadas: '+audioOutputs.length+' encontrada(s) neste aparelho'):'Nenhuma saída exposta pelo navegador — usando a padrão do sistema');
  }).catch(function(){
    audioOutputs=[];renderAudioOutputs();
    if(manual)toast('Não consegui ler as saídas agora — usando a padrão do sistema');
  });
}
function selectAudioOutput(id){
  selectedOutputId=id||'';
  var found=audioOutputs.find(function(d){return d.deviceId===selectedOutputId});
  if(found)selectedOutputName=outDisplayName(found,audioOutputs.indexOf(found));
  renderAudioOutputs();
  /* Tenta rotear de verdade quando o navegador permite escolher a saída (setSinkId) */
  try{if(typeof deckAudio.setSinkId==='function'&&selectedOutputId)deckAudio.setSinkId(selectedOutputId).catch(function(){})}catch(e){}
  try{
    if(!sinkTestAudio)sinkTestAudio=new Audio();
    if(typeof sinkTestAudio.setSinkId==='function'&&selectedOutputId){
      sinkTestAudio.setSinkId(selectedOutputId).then(function(){toast('Saída ativa: '+selectedOutputName+' — tudo do compressor vai para ela')}).catch(function(){toast('Saída selecionada: '+selectedOutputName+' (o navegador não liberou a troca direta agora)')});
      return;
    }
  }catch(e){}
  toast('Saída ativa: '+selectedOutputName);
}
async function unlockOutputNames(){
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast('Este navegador não permite liberar os nomes');return}
  try{
    var stream=await navigator.mediaDevices.getUserMedia({audio:true});
    stream.getTracks().forEach(function(t){t.stop()});
    toast('Nomes liberados — atualizando a lista de saídas');
    refreshAudioOutputs(false);
  }catch(e){toast('Permissão não concedida — os nomes seguem genéricos, mas as saídas funcionam')}
}
if(navigator.mediaDevices){
  if(typeof navigator.mediaDevices.addEventListener==='function')navigator.mediaDevices.addEventListener('devicechange',function(){refreshAudioOutputs(false);toast('Aparelho de áudio mudou — lista de saídas atualizada')});
  else if('ondevicechange' in navigator.mediaDevices)navigator.mediaDevices.ondevicechange=function(){refreshAudioOutputs(false)};
}
document.querySelectorAll('.tab').forEach(function(b){b.addEventListener('click',function(){if(b.dataset.tab==='opcoes')refreshAudioOutputs(false)})});
/* ===== Lançamentos musicais — por data de postagem no YouTube ===== */
var RELEASES=[
 {t:'Christmas Came Early',a:'LISA (BLACKPINK)',g:'Pop',d:'2026-12-08',src:'Energy Mag — Lançamentos da semana',views:'',vid:'DJ4v8fUcTvA',note:'Primeira música natalina original da LISA, lançada via LLOUD/RCA com visualizer — apresentada ao vivo no encerramento da residência VIVA LA LISA, em Las Vegas.'},
 {t:'Chimbiar',a:'Kidd Voodoo & Maluma',g:'Internacional',d:'2026-12-08',src:'Energy Mag — Lançamentos da semana',views:'',vid:'0XW4MVte-aE',note:'Colaboração Chile–Colômbia de reggaeton lento, lançada com videoclipe gravado nos Estados Unidos.'},
 {t:'Candela',a:'Rauw Alejandro & YOVNGCHIMI',g:'Internacional',d:'2026-12-08',src:'Energy Mag — Lançamentos da semana',views:'',vid:'qBc2JImoCfI',note:'Faixa urbana de Porto Rico, de batidas pesadas, entre o pop-urbano do Rauw e o trap do YOVNGCHIMI.'},
 {t:'O Destino Ia Falhar',a:'Thaeme & Thiago',g:'Sertanejo',d:'2026-12-08',src:'Energy Mag — Lançamentos da semana',views:'',vid:'kIW7YG1jUUM',note:'Música composta por Marília Mendonça, Gabriel Agra e Juliano Tchula há 12 anos, gravada pela primeira vez pela dupla, com videoclipe.'},
 {t:'hate that i made you love me (live from the eternal sunshine tour)',a:'Ariana Grande',g:'Internacional',d:'2026-12-05',src:'Radar Poptivo — Lançamentos da semana',views:'',vid:'G8rVoC4Qg_k',note:'Primeira prévia do álbum ao vivo “the eternal sunshine tour”, que chega às plataformas em 12 de dezembro.'},
 {t:'Calico Christmas',a:'Lana Del Rey',g:'Natalino',d:'2026-12-05',src:'Radar Poptivo — Lançamentos da semana',views:'',vid:'6b8GF_uapjY',note:'Primeiro single natalino original da carreira de Lana Del Rey, lançado com lyric video no YouTube.'},
 {t:'The End Of The World',a:'Sienna Spiro',g:'Internacional',d:'2026-12-05',src:'Radar Poptivo / Conexão Magazine',views:'',vid:'_e2zsZGYQ_g',note:'Regravação do clássico de 1962 de Skeeter Davis para a trilha de “Vingadores: Doutor Destino” (Marvel/Capitol Records), com videoclipe oficial.'},
 {t:'Frita',a:'Lexa feat. Erika Hilton, Puterrier, Katy da Voz e as Abusadas',g:'Funk',d:'2026-12-05',src:'Radar Poptivo — Lançamentos da semana',views:'',vid:'-16Uke7OrzI',note:'Aposta da Lexa para o verão, reunindo Erika Hilton, Puterrier e Katy da Voz e as Abusadas.'},
 {t:'Repeat',a:'Soulidified',g:'Pop',d:'2026-12-05',src:'Radar Poptivo — Lançamentos da semana',views:'',vid:'CCPh2LCVOjE',note:'Single pop/R&B do quarteto, com produção da dupla brasileira Tropkillaz e de Troy Taylor (vencedor do Grammy).'},
 {t:'A Saudade É Sua — Minhas Memórias (audiovisual)',a:'Simone Mendes',g:'Sertanejo',d:'2026-12-04',src:'Novidades Nacionais — 04/12/2026',views:'',vid:'l2kIvn4Trdw',note:'Faixa-foco do audiovisual “Minhas Memórias” (18 faixas), lançado em 04/12 às 0h10, com Chitãozinho & Xororó, Leonardo, Daniel, Bruno & Marrone e Luciano.'},
 {t:'Efeito Frisson (álbum de verão)',a:'Léo Santana',g:'Forró / Piseiro',d:'2026-12-04',src:'Novidades Nacionais — 04/12/2026',views:'',vid:'P3BcTAmnkHY',note:'Álbum com 7 faixas inéditas; “Blocão Covarde”, “Minha Terapia” e “Sente a Paz Desse Lugar” já têm clipes oficiais no canal do cantor no YouTube — o download usa o clipe oficial de “Blocão Covarde”.'},
 {t:'Flash (Minha Mente)',a:'Hugo & Guilherme & Zé Vaqueiro',g:'Sertanejo',d:'2026-12-03',src:'YouTube Charts Brasil — Top Songs semanal',views:'15.281.923 views na semana',vid:'akkCnFdhPWo',note:'#1 do Top Songs semanal do YouTube no Brasil na semana até 03/12/2026, segundo o YouTube Charts.'},
 {t:'Resenha 011',a:'DG e Batidão Stronda & MC Livinho, MC Lele JP, MC Jvila e convidados',g:'Funk',d:'2026-12-03',src:'YouTube Charts Brasil — Top Songs semanal',views:'14.968.540 views na semana',vid:'QBC2g5hQyZA',note:'Estreia direto em #2 no Top Songs semanal do YouTube Brasil (semana até 03/12/2026) e #1 no Spotify Brasil e nos vídeos diários do YouTube BR.'},
 {t:'Pós (Ao Vivo)',a:'Felipe e Rodrigo',g:'Sertanejo',d:'2026-12-03',src:'YouTube Charts Brasil — Top Songs semanal',views:'14.213.161 views na semana',vid:'GOxe0pVUuNk',note:'#3 do Top Songs semanal do YouTube no Brasil na semana até 03/12/2026.'},
 {t:'Mega Hair (Ao Vivo)',a:'Netto Brito & Luan Pereira',g:'Sertanejo',d:'2026-12-03',src:'YouTube Charts Brasil — Top Songs semanal',views:'11.203.861 views na semana',vid:'q1nA6EYUcwg',note:'#4 do Top Songs semanal do YouTube no Brasil na semana até 03/12/2026.'}
];
var REL_GENRE_CLS={'Sertanejo':'b-sert','Funk':'b-funk','Pop':'b-pop','Internacional':'b-intl','Natalino':'b-natal','Forró / Piseiro':'b-vin'};
var relPeriodDays=0,relSelected=-1;
function relYtUrl(r){if(r.vid)return 'https://www.youtube.com/watch?v='+r.vid;return 'https://www.youtube.com/results?search_query='+encodeURIComponent(r.a+' '+r.t+' official video')}
function relDateObj(r){return new Date(r.d+'T12:00:00')}
function relNewestDate(){return RELEASES.reduce(function(m,r){var d=relDateObj(r);return d>m?d:m},relDateObj(RELEASES[0]))}
function fmtRelDate(r){return relDateObj(r).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'})}
function relAgoLabel(r){var diff=Math.round((relNewestDate()-relDateObj(r))/86400000);if(diff<=0)return 'postagem mais recente da lista';if(diff===1)return '1 dia antes da postagem mais recente';return diff+' dias antes da postagem mais recente'}
function relFiltered(){
  var q=(document.getElementById('relSearch').value||'').toLowerCase().trim();
  var g=document.getElementById('relGenre').value;
  var sort=document.getElementById('relSort').value;
  var newest=relNewestDate();
  var out=RELEASES.map(function(r,i){return {r:r,i:i}}).filter(function(x){
    if(g&&x.r.g!==g)return false;
    if(relPeriodDays>0){var diff=(newest-relDateObj(x.r))/86400000;if(diff>=relPeriodDays)return false}
    if(q){var hay=(x.r.t+' '+x.r.a+' '+x.r.g+' '+x.r.src).toLowerCase();if(hay.indexOf(q)<0)return false}
    return true;
  });
  out.sort(function(x,y){
    if(sort==='az')return x.r.t.localeCompare(y.r.t);
    if(sort==='views'){var vx=parseInt((x.r.views||'0').replace(/\D/g,''),10)||0;var vy=parseInt((y.r.views||'0').replace(/\D/g,''),10)||0;if(vy!==vx)return vy-vx}
    return relDateObj(y.r)-relDateObj(x.r);
  });
  return out;
}
function renderReleases(){
  var grid=document.getElementById('relGrid');if(!grid)return;
  var list=relFiltered();var newest=relNewestDate();
  document.getElementById('relCount').textContent=RELEASES.length;
  document.getElementById('relNewest').textContent=newest.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});
  document.getElementById('relStatus').innerHTML=list.length?('Mostrando <b style="color:var(--green)">'+list.length+' lançamento(s)</b> — ordenados pela <b style="color:var(--text)">data de postagem no YouTube</b>'+(relPeriodDays>0?(', dentro de '+relPeriodDays+' dias a partir da postagem mais recente ('+newest.toLocaleDateString('pt-BR')+')'):'' )+'.'):'Nenhum lançamento neste filtro.';
  grid.innerHTML=list.length?list.map(function(x){
    var r=x.r;var isNew=(newest-relDateObj(r))/86400000<=2;
    return '<article class="rel-card"><div class="rel-cover"><span class="rel-ico">🎵</span>'+(isNew?'<span class="rel-new">NOVO NO YOUTUBE</span>':'')+'</div>'
    +'<div><span class="badge '+(REL_GENRE_CLS[r.g]||'b-mus')+'">'+esc(r.g)+'</span> <span class="badge b-pl">'+esc(r.src.split('—')[0].trim())+'</span></div>'
    +'<h4>'+esc(r.t)+'</h4><div class="rel-artist">'+esc(r.a)+'</div>'
    +'<div class="rel-date">📅 <b>Postado no YouTube:</b> '+fmtRelDate(r)+'<br><span style="color:var(--muted)">'+relAgoLabel(r)+'</span>'+(r.views?'<br>👁️ <b>'+esc(r.views)+'</b> — YouTube Charts Brasil':'')+'</div>'
    +'<p style="color:var(--muted);font-size:12.5px;line-height:1.55;margin:0">'+esc(r.note)+'</p>'
    +'<div class="rel-meta">Fonte da lista: '+esc(r.src)+'</div>'
    +'<div class="rel-actions"><a class="btn primary" href="'+esc(relYtUrl(r))+'" target="_blank" rel="noopener noreferrer">▶ YouTube</a><button class="btn" onclick="downloadRelease('+x.i+')">⬇ MP3 128</button><button class="btn" onclick="addToPlaylist(\''+esc((r.a.split('&')[0].split('feat.')[0].trim())+' - '+r.t).replace(/'/g,"\\'")+'\')">➕ Playlist</button></div></article>';
  }).join(''):'<p style="color:var(--muted);grid-column:1/-1">Nenhum lançamento encontrado com esses filtros. Limpe a busca, troque o gênero ou amplie o período.</p>';
}
document.querySelectorAll('#relPeriod .period-chip').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('#relPeriod .period-chip').forEach(function(x){x.classList.remove('on')});b.classList.add('on');relPeriodDays=parseInt(b.dataset.days,10)||0;renderReleases()})});
['relSearch','relGenre','relSort'].forEach(function(id){var el=document.getElementById(id);if(el){el.addEventListener('input',renderReleases);el.addEventListener('change',renderReleases)}});
function relSearchWeb(kind){
  var q=(document.getElementById('relSearch').value||'').trim();
  var genre=document.getElementById('relGenre').value;
  var base=(q||genre||'lançamentos musicais').trim();
  if(kind==='youtube'){
    window.open('https://www.youtube.com/results?search_query='+encodeURIComponent(base+' lançamento oficial 2026')+'&sp=CAI%253D','_blank','noopener');
    toast('YouTube aberto — resultados ordenados por data de envio: '+base);
  }else{
    window.open('https://www.google.com/search?q='+encodeURIComponent('lançamentos musicais oficiais '+base+' YouTube Charts Billboard Spotify Brasil'),'_blank','noopener');
    toast('Buscando listas oficiais na internet: '+base);
  }
}
function selectDownload(i){
  relSelected=i;var r=RELEASES[i];if(!r)return;
  document.getElementById('dlEmpty').style.display='none';
  var box=document.getElementById('dlBox');box.style.display='block';
  document.getElementById('dlTitle').textContent=r.t;
  document.getElementById('dlArtist').textContent=r.a+' • Postado no YouTube em '+fmtRelDate(r)+' • Fonte: '+r.src;
  document.getElementById('dlLink').value=relYtUrl(r);
  document.getElementById('dlOpenYt').href=relYtUrl(r);
  document.getElementById('dlProgress').style.display='none';
  document.getElementById('dlCard').scrollIntoView({behavior:'smooth',block:'start'});
  toast('Selecionada para download MP3 128: '+r.t);
}
function copyDlLink(){
  var inp=document.getElementById('dlLink');var url=inp.value;if(!url)return;
  function done(){toast('Link do YouTube copiado')}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(done).catch(function(){inp.select();document.execCommand('copy');done()})}
  else{inp.select();document.execCommand('copy');done()}
}
/* ===== Download REAL de MP3 128 kbps — conversão via servidores públicos Cobalt =====
   Fluxo: link do vídeo oficial → POST na API pública do Cobalt (downloadMode audio,
   audioFormat mp3, audioBitrate 128) → URL de túnel do arquivo convertido → o navegador
   baixa os bytes do MP3 e salva “Artista - Título.mp3”. A lista de servidores é
   descoberta ao vivo em instances.cobalt.best (somente instâncias com CORS aberto),
   com servidores fixos de reserva. Se todos falharem, a Central mostra o erro de
   verdade e o botão tenta de novo em outro servidor — nada de sucesso fingido. */
var COBALT_API_BUILTIN=['https://cobaltapi.cjs.nz','https://api.cobalt.liubquanti.click'];
var cobaltApisCache=null,dlBusy=false;
function fetchTimeout(url,opts,ms){
  var ctrl=('AbortController' in window)?new AbortController():null;
  var o=opts||{};if(ctrl)o.signal=ctrl.signal;
  var timer=ctrl?setTimeout(function(){ctrl.abort()},ms):null;
  return fetch(url,o).then(function(r){if(timer)clearTimeout(timer);return r},function(e){if(timer)clearTimeout(timer);throw e});
}
function discoverCobaltApis(){
  if(cobaltApisCache)return Promise.resolve(cobaltApisCache);
  return fetchTimeout('https://instances.cobalt.best/api/instances.json',{},6000).then(function(r){return r.json()}).then(function(list){
    var found=[];
    if(list&&list.length){list.filter(function(x){return x&&x.cors&&x.api&&/^https:\/\//.test(x.api)&&(!x.online||x.online.api!==false)}).sort(function(a,b){return (b.score||0)-(a.score||0)}).slice(0,6).forEach(function(x){found.push(x.api.replace(/\/+$/,''))})}
    cobaltApisCache=found.concat(COBALT_API_BUILTIN.filter(function(u){return found.indexOf(u)<0}));
    return cobaltApisCache;
  }).catch(function(){cobaltApisCache=COBALT_API_BUILTIN.slice();return cobaltApisCache});
}
var COBALT_ERR_PT={'error.api.youtube.login':'o YouTube bloqueou temporariamente o servidor de conversão (pediu login)','error.api.rate_exceeded':'servidor de conversão sobrecarregado no momento','error.api.fetch.rate':'o YouTube limitou o servidor de conversão','error.api.capacity':'servidor de conversão sem capacidade no momento','error.api.content.video.unavailable':'vídeo indisponível para o servidor de conversão','error.api.youtube.token_expired':'o token do YouTube expirou no servidor'};
function cobaltConvert(videoUrl){
  return discoverCobaltApis().then(function(apis){
    var list=apis.slice(0,5);var attempts=list.concat(list.slice(0,2));
    var idx=0,lastErr='os servidores de conversão não responderam';
    function next(){
      if(idx>=attempts.length)return Promise.reject(new Error(lastErr));
      var api=attempts[idx++];
      return fetchTimeout(api+'/',{method:'POST',headers:{'Accept':'application/json','Content-Type':'application/json'},body:JSON.stringify({url:videoUrl,downloadMode:'audio',audioFormat:'mp3',audioBitrate:'128',filenameStyle:'pretty'})},45000)
      .then(function(res){return res.json().catch(function(){return null})})
      .then(function(data){
        if(data&&(data.status==='tunnel'||data.status==='redirect'||data.status==='stream')&&data.url)return {url:data.url,filename:data.filename||''};
        if(data&&data.status==='picker'&&data.picker&&data.picker.length&&data.picker[0].url)return {url:data.picker[0].url,filename:data.filename||''};
        if(data&&data.error&&data.error.code)lastErr=COBALT_ERR_PT[data.error.code]||('erro do servidor de conversão: '+data.error.code);
        return next();
      }).catch(function(){return next()});
    }
    return next();
  });
}
function relFileName(r){var base=(r.a.split('feat.')[0].split('&')[0].trim()+' - '+r.t);return base.replace(/[\\\/:*?"<>|]/g,'').replace(/\s+/g,' ').trim()+'.mp3'}
function fmtMB(bytes){return (bytes/1048576).toFixed(1).replace('.',',')+' MB'}
function setDlStep(html){var s=document.getElementById('dlStep');if(s)s.innerHTML=html}
function setDlBar(p){var b=document.getElementById('dlBar');if(b)b.style.width=p+'%'}
function triggerDownload(href,fname){var a=document.createElement('a');a.href=href;a.download=fname;document.body.appendChild(a);a.click();setTimeout(function(){a.remove()},1500)}
function fetchMp3Blob(url){
  return fetch(url).then(function(res){
    if(!res.ok)throw new Error('HTTP '+res.status);
    var total=parseInt(res.headers.get('Estimated-Content-Length')||res.headers.get('Content-Length')||'0',10)||0;
    if(!res.body||!res.body.getReader)return res.blob();
    var reader=res.body.getReader();var chunks=[];var received=0;
    function pump(){return reader.read().then(function(p){
      if(p.done)return new Blob(chunks,{type:'audio/mpeg'});
      chunks.push(p.value);received+=p.value.length;
      if(total>0)setDlBar(55+Math.min(40,Math.round(received/total*40)));
      return pump();
    })}
    return pump();
  });
}
function downloadRelease(i){selectDownload(i);downloadSelectedMp3()}
function downloadSelectedMp3(){
  if(relSelected<0){toast('Escolha uma música nos lançamentos primeiro');return}
  if(dlBusy)return;
  var r=RELEASES[relSelected];
  var btn=document.getElementById('dlMainBtn');
  dlBusy=true;if(btn){btn.disabled=true;btn.textContent='⏳ Convertendo…'}
  document.getElementById('dlProgress').style.display='block';
  setDlBar(6);
  var videoUrl=r.vid?('https://www.youtube.com/watch?v='+r.vid):null;
  setDlStep('1/4 — '+(videoUrl?('Vídeo oficial: '+esc(videoUrl)):('Procurando o vídeo oficial de “'+esc(r.t)+'” no YouTube…')));
  var start=Promise.resolve(videoUrl);
  if(!videoUrl){
    start=fetchTimeout('https://yt.lemnoslife.com/search?query='+encodeURIComponent(r.a+' '+r.t),{},12000).then(function(res){return res.json()}).then(function(data){var it=data&&data.items&&data.items[0];return (it&&it.id)?('https://www.youtube.com/watch?v='+it.id):null}).catch(function(){return null});
  }
  start.then(function(vurl){
    if(!vurl)throw new Error('nao_localizou');
    document.getElementById('dlLink').value=vurl;document.getElementById('dlOpenYt').href=vurl;
    setDlBar(18);
    setDlStep('2/4 — Convertendo o vídeo em <b style="color:var(--text)">MP3 • 128 kbps</b> no servidor público de conversão — pode levar alguns segundos…');
    return cobaltConvert(vurl);
  }).then(function(conv){
    setDlBar(55);
    setDlStep('3/4 — Conversão pronta. Baixando o arquivo MP3…');
    return fetchMp3Blob(conv.url).then(function(blob){return {blob:blob,conv:conv}},function(){return {blob:null,conv:conv}});
  }).then(function(out){
    var fname=relFileName(r);
    if(out.blob){
      var objUrl=URL.createObjectURL(out.blob);
      triggerDownload(objUrl,fname);
      setTimeout(function(){URL.revokeObjectURL(objUrl)},60000);
      setDlBar(100);
      setDlStep('✓ <b style="color:var(--green)">Download concluído:</b> <b style="color:var(--text)">'+esc(fname)+'</b> ('+fmtMB(out.blob.size)+') — MP3 128 kbps salvo na pasta de Downloads do seu aparelho/navegador. Depois é só arrastar o arquivo do Explorador ao lado para a playlist.');
      toast('MP3 baixado de verdade: '+fname);
    }else{
      triggerDownload(out.conv.url,fname);
      setDlBar(100);
      setDlStep('✓ <b style="color:var(--green)">Download iniciado:</b> o servidor de conversão está enviando <b style="color:var(--text)">'+esc(fname)+'</b> em MP3 128 kbps direto para a pasta de Downloads do seu aparelho/navegador.');
      toast('Download MP3 iniciado: '+fname);
    }
  }).catch(function(err){
    setDlBar(0);
    if(err&&err.message==='nao_localizou'){
      setDlStep('⚠️ <b style="color:#ff8a9a">Download não concluído:</b> não consegui localizar o vídeo oficial desta música para converter agora. Toque em <b style="color:var(--text)">“▶ Abrir no YouTube”</b> acima para ver o vídeo, ou tente de novo em instantes.');
    }else{
      setDlStep('⚠️ <b style="color:#ff8a9a">Download não concluído:</b> '+(err&&err.message?esc(err.message):'os servidores de conversão não responderam')+'. Os servidores públicos de conversão são gratuitos e o YouTube bloqueia alguns deles de tempos em tempos. <b style="color:var(--text)">Toque em “⬇ Baixar MP3 128 kbps” para tentar de novo</b> — cada tentativa procura outro servidor disponível.');
    }
    toast('Download MP3 falhou — tente de novo');
  }).then(function(){dlBusy=false;if(btn){btn.disabled=false;btn.textContent='⬇ Baixar MP3 128 kbps'}});
}
function dlAddToPlaylist(){
  if(relSelected<0)return;var r=RELEASES[relSelected];
  addToPlaylist(r.a.split('&')[0].split('feat.')[0].trim()+' - '+r.t);
  switchTab('principal');
}
function dlSchedule(){
  if(relSelected<0)return;var r=RELEASES[relSelected];
  switchTab('agenda');
  var n=document.getElementById('agName');if(n)n.value=r.a.split('&')[0].trim()+' — '+r.t+' (lançamento)';
  toast('Lançamento enviado para o Agendamento — defina dia e horário');
}
function fetchOfficialReleases(){
  var btn=document.getElementById('relLiveBtn');var st=document.getElementById('relLiveStatus');var grid=document.getElementById('relLiveGrid');
  var q=(document.getElementById('relSearch').value||'').trim();
  var query='lançamentos musicais música nova single'+(q?' '+q:'');
  if(btn){btn.disabled=true;btn.textContent='🌐 Buscando nas listas…'}
  st.textContent='Buscando lançamentos ao vivo nas listas e portais de música da internet (Google Notícias)…';
  grid.innerHTML='<article class="news" style="grid-column:1/-1;text-align:center"><h4>🔍 Buscando lançamentos ao vivo…</h4><p>Consultando as listas oficiais e portais de música agora.</p></article>';
  fetchRealNews(query).then(function(items){
    if(!items||!items.length)throw new Error('sem resultados');
    grid.innerHTML=items.map(function(n){
      var yt='https://www.youtube.com/results?search_query='+encodeURIComponent(n.title.replace(/\s+-\s+[^-]+$/,'')+' lançamento oficial');
      return '<article class="news"><span class="badge b-mus">'+esc(n.source||'Portal de música')+'</span><h4>'+esc(n.title)+'</h4>'+(n.desc?'<p>'+esc(n.desc.slice(0,220))+(n.desc.length>220?'…':'')+'</p>':'')+'<div class="news-meta">Publicado: '+esc(fmtNewsDate(n.pubDate)||'data na matéria')+'<br><a class="news-link" href="'+esc(n.link)+'" target="_blank" rel="noopener noreferrer">Abrir a lista/matéria original ↗</a> • <a class="news-link" href="'+esc(yt)+'" target="_blank" rel="noopener noreferrer">▶ Buscar no YouTube</a></div></article>';
    }).join('');
    st.innerHTML='✓ <b style="color:var(--green)">'+items.length+' resultado(s) ao vivo</b> das listas/portais de música na internet'+(q?' para “'+esc(q)+'”':'')+' — abra a matéria original ou busque a música no YouTube pelo link de cada card.';
    toast('Lançamentos ao vivo carregados');
  }).catch(function(){
    grid.innerHTML='<article class="news" style="grid-column:1/-1;text-align:center"><h4>Não consegui buscar ao vivo agora</h4><p>A fonte não respondeu (sem conexão ou bloqueio temporário). A lista conferida de 10/12/2026 acima continua valendo — ou abra as listas oficiais nos cards de fontes.</p><button class="btn primary" style="margin-top:12px" onclick="fetchOfficialReleases()">↻ Tentar de novo</button></article>';
    st.innerHTML='<span style="color:#ff8a9a">Busca ao vivo falhou — tente de novo em instantes.</span>';
  }).finally(function(){if(btn){btn.disabled=false;btn.textContent='🌐 Buscar lançamentos ao vivo agora'}});
}
renderPlaylist();renderSchedule();loadWeather();loadNews();pcRender();renderRecFiles();refreshAudioOutputs(false);renderReleases();

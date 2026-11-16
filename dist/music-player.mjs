const $=id=>document.getElementById(id);
const audio=$('music-audio'),playButton=$('music-play'),record=$('record-open');
const seek=$('music-seek'),list=$('playlist'),book=$('lyrics-lines');
let songs=[],selected=0,generation=0,wantPlaying=false,seeking=false,lastBook=-1;
export function formatTime(value){if(!Number.isFinite(value)||value<0)return '0:00';return `${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,'0')}`;}
const note=message=>{$('music-note').textContent=message;};
function progress(){
  const duration=Number.isFinite(audio.duration)?audio.duration:(songs[selected]?.duration||0);
  $('music-duration').textContent=formatTime(duration);
  if(!seeking){$('music-current').textContent=formatTime(audio.currentTime);seek.value=duration?Math.round(audio.currentTime/duration*1000):0;}
  seek.disabled=!Number.isFinite(audio.duration)||audio.duration<=0;
  seek.setAttribute('aria-valuetext',`${formatTime(audio.currentTime)} / ${formatTime(duration)}`);
}
function playback(){
  const playing=!audio.paused&&!audio.ended;
  const loading=wantPlaying&&!playing;
  playButton.textContent=playing?'暂停 Ⅱ':loading?'加载中…':'播放 ▶';
  playButton.setAttribute('aria-label',playing?'暂停当前歌曲':loading?'取消加载':'播放当前歌曲');
  record.setAttribute('aria-label',`${playing?'暂停':'播放'}${songs[selected]?.title||'歌曲'}`);
  record.setAttribute('aria-pressed',String(playing));
  $('music').classList.toggle('is-playing',playing);
  record.querySelector('.record-switch').textContent=playing?'Ⅱ':'▶';
  list.querySelectorAll('[data-song]').forEach((button,i)=>{
    const active=i===selected;button.setAttribute('aria-pressed',String(active));
    button.querySelector('.track-arrow').textContent=active&&playing?'Ⅱ':'▷';
  });
}
function renderSong(){
  const song=songs[selected];
  $('song-title').textContent=song.title;$('song-artist').textContent=song.artist;
  $('lyrics-title').textContent=song.title;$('lyrics-artist').textContent=song.artist;
  if(lastBook!==selected){
    book.replaceChildren();
    for(const line of song.lyrics){const p=document.createElement('p');p.textContent=line||'\u00a0';if(!line)p.className='lyric-break';book.append(p);}
    $('lyrics-credits').replaceChildren();
    for(const credit of song.credits){const p=document.createElement('p');p.textContent=credit;$('lyrics-credits').append(p);}
    $('lyrics-scroll').scrollTop=0;lastBook=selected;
  }
  playback();progress();
}
function pause(){generation++;wantPlaying=false;audio.pause();note('已暂停，点唱片继续听。');playback();}
async function play(){
  if(!songs.length)return;
  const ticket=++generation;wantPlaying=true;
  if(!audio.getAttribute('src')||audio.error){audio.src=songs[selected].audio;audio.load();}
  note('正在加载这首歌…');playback();
  try{
    await audio.play();
    if(ticket!==generation){if(!wantPlaying)audio.pause();return;}
    note('正在播放 · 随手翻翻旁边的歌词本');playback();
  }catch(error){
    if(ticket!==generation)return;
    wantPlaying=false;
    note(error.name==='NotAllowedError'?'点一下播放按钮，开始听歌。':'音频暂时没加载出来，请点播放重试。');
    playback();
  }
}
function choose(index,autoplay=true){
  if(!songs.length)return;
  const next=(index+songs.length)%songs.length;
  if(next!==selected||!audio.getAttribute('src')){
    generation++;wantPlaying=false;audio.pause();selected=next;
    audio.src=songs[selected].audio;audio.load();renderSong();
  }
  if(autoplay)play();
}
function toggle(){if(wantPlaying||!audio.paused)pause();else play();}
playButton.addEventListener('click',toggle);record.addEventListener('click',toggle);
$('song-prev').addEventListener('click',()=>choose(selected-1));
$('song-next').addEventListener('click',()=>choose(selected+1));
list.addEventListener('click',e=>{const b=e.target.closest('[data-song]');if(b)choose(Number(b.dataset.song));});
audio.addEventListener('playing',()=>{
  if(!wantPlaying){audio.pause();return;}
  note('正在播放 · 随手翻翻旁边的歌词本');playback();
});
audio.addEventListener('pause',playback);
audio.addEventListener('waiting',()=>{if(wantPlaying)note('缓冲一下，马上继续…');});
audio.addEventListener('error',()=>{generation++;wantPlaying=false;note('音频暂时没加载出来，请点播放重试。');playback();});
audio.addEventListener('loadedmetadata',progress);audio.addEventListener('durationchange',progress);
audio.addEventListener('timeupdate',progress);
audio.addEventListener('ended',()=>choose(selected+1));
seek.addEventListener('input',()=>{seeking=true;$('music-current').textContent=formatTime(audio.duration*Number(seek.value)/1000);});
seek.addEventListener('change',()=>{
  if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(seek.value)/1000;
  seeking=false;progress();
});
seek.addEventListener('blur',()=>{seeking=false;progress();});
window.addEventListener('site:pause-music',()=>{if(wantPlaying||!audio.paused)pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)playback();});
async function init(){
  try{
    const response=await fetch(new URL('./assets/music/tracks.json',import.meta.url));if(!response.ok)throw Error('tracks');
    songs=await response.json();if(songs.length!==7||songs.some(s=>!s.audio||!Array.isArray(s.lyrics)))throw Error('tracks');
    list.replaceChildren();
    songs.forEach((song,i)=>{
      const li=document.createElement('li'),button=document.createElement('button');button.type='button';button.dataset.song=i;
      const number=document.createElement('span');number.className='track-no';number.textContent=String(i+1).padStart(2,'0');
      const info=document.createElement('span'),title=document.createElement('span'),artist=document.createElement('span');
      title.className='track-title';title.textContent=song.title;artist.className='track-artist';artist.textContent=song.artist;info.append(title,artist);
      const mark=document.createElement('span');mark.className='track-arrow';mark.setAttribute('aria-hidden','true');mark.textContent='▷';
      button.append(number,info,mark);li.append(button);list.append(li);
    });
    playButton.disabled=false;record.disabled=false;$('song-prev').disabled=false;$('song-next').disabled=false;
    renderSong();note('点唱片或选一首歌，在这里听。');
  }catch(error){note('歌单暂未加载，请刷新页面再试。');}
}
init();

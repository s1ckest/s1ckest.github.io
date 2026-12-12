const live = document.getElementById("live");
const duration = 2400;
const state = {gear:"drive",signal:"good",night:false,route:0,voice:true,active:true,centered:false,size:"17"};
let recoveryTimer;

const icons = {
  nav:'<path d="m5 20 7-16 7 16-7-4-7 4Z"/>',
  turn:'<path d="M7 21v-8a6 6 0 0 1 6-6h7M15 2l5 5-5 5"/>',
  straight:'<path d="M12 20V4m-4 4 4-4 4 4"/>',
  lane:'<path d="M7 21v-8a6 6 0 0 1 6-6h7m-5-5 5 5-5 5"/>',
  volume:'<path d="M4 10v4h4l5 4V6l-5 4Zm12-1a4.5 4.5 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>',
  mute:'<path d="M4 10v4h4l5 4V6l-5 4Zm12 0 5 5m0-5-5 5"/>',
  target:'<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
  gps:'<path d="M17 12a5 5 0 0 1-9 3M7 12a5 5 0 0 1 8-4m4 9A9 9 0 0 0 7 4m-3 3a9 9 0 0 0 13 13M3 3l18 18"/>',
  car:'<path d="m4 14 2-6h12l2 6v5h-3v-2H7v2H4Zm0 0h16M8 8l1-2h6l1 2"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  circle:'<circle cx="12" cy="12" r="8"/>',
  selected:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
  compass:'<path d="m12 3 6 16-6-4-6 4Z" fill="currentColor"/>',
  end:'<path d="M6 6h12v12H6z"/>',
  bars:'<path d="M5 17v3m5-7v7m5-12v12m5-17v17"/>'
};
const ico = (name, width=1.7, cls="") => '<svg class="ico '+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+icons[name]+'</svg>';
const routes = [
  {minutes:"12", road:"via Alexander Ave", miles:"4.1 mi",eta:"4:42",nightEta:"8:26",distance:"0.4",lane:"Alexander Ave"},
  {minutes:"16", road:"via Spencer Ave", miles:"5.8 mi",eta:"4:46",nightEta:"8:30",distance:"1.2",lane:"Spencer Ave"}
];

function routePicker(s) {
  const options=routes.map((r,i) => `<button class="screen-btn route-option" type="button" data-route="${i}" aria-pressed="${s.route===i}">${ico(s.route===i?"selected":"circle")}<span><strong>${r.minutes} min</strong><small>${r.road}</small></span><span class="delta">${r.miles}</span></button>`).join("");
  return `<div class="rail-title">${ico("car")} In Park</div><h2 class="park-heading">Fort Baker</h2><p class="park-sub">Choose a route</p><div class="route-list" aria-label="Route options">${options}</div><button class="screen-btn primary" type="button" data-action="start">Start guidance ${ico("arrow")}</button>`;
}

function turnGuidance(s, r) {
  if (!s.active) return `<div class="gps-status idle">${ico("nav")}<h2>Guidance ended</h2><p>Shift to Park to choose another route.</p></div>`;
  if (s.signal!=="good") {
    const restoring=s.signal==="restore";
    return `<div class="gps-status">${ico(restoring?"target":"gps",1.5)}<h2>${restoring?"Checking position":"GPS signal lost"}</h2><p>${restoring?"Matching your position to the planned route.":"Showing the last known position. Turn prompts paused."}</p></div>`;
  }
  return `<div class="turn">${ico("turn",2.15)}<strong>${r.distance}<small>mi</small></strong></div><h2 class="turn-location">${r.lane}</h2><div class="lanes" aria-label="Use the right exit lane">${ico("straight")}${ico("straight")}${ico("lane",2.05,"current")}</div>`;
}

function tripAndControls(s, r) {
  const canEstimate=s.active&&s.signal==="good";
  return `<div class="trip" aria-label="Trip estimate"><div><strong>${canEstimate?(s.night?r.nightEta:r.eta):"—"}</strong><span>Arrival PM</span></div><div><strong>${canEstimate?r.minutes+" min":"—"}</strong><span>Remaining</span></div><div><strong>${canEstimate?r.miles:"—"}</strong><span>Distance</span></div></div><div class="rail-actions"><button class="screen-btn vox" type="button" data-action="voice" aria-pressed="${s.voice}" ${!s.active?"disabled":""}>${ico(s.voice?"volume":"mute")} Voice ${s.voice?"on":"off"}</button><button class="screen-btn" type="button" data-action="end" aria-label="End guidance" ${!s.active?"disabled":""}>${ico("end")}</button></div>`;
}

function display(el,s) {
  const mode=s.gear==="park"?"park":s.signal==="good"?"drive":s.signal;
  const r=routes[s.route];
  const positionMode=mode==="lost"||mode==="restore";
  const map=mapData.render({night:s.night,mode,route:s.route});
  const canRecenter=s.gear==="drive"&&s.signal==="good"&&s.active;
  el.dataset.size=s.size;
  el.innerHTML=`<div class="display-shell ${s.night?"night":""}"><div class="display-head"><div class="disp-brand">${ico("nav")} Navigation</div><div class="disp-meta"><span>${s.night?"8:14":"4:30"}</span>${ico(positionMode?"gps":"bars")}<span class="transmission" aria-label="${mode==="park"?"Park":"Drive"}">${mode==="park"?"P":"D"}</span></div></div><div class="display-body"><section class="rail" aria-label="${mode==="park"?"Route selection":"Guidance"}">${mode==="park"?routePicker(s):`<div class="rail-title">${ico("nav")} Fort Baker</div>${turnGuidance(s,r)}${tripAndControls(s,r)}`}</section><div class="map ${canRecenter&&s.centered?"centered":""}">${map}<div class="compass" aria-label="North is up">${ico("compass")}N</div>${positionMode?'<div class="map-note">LAST KNOWN POSITION</div>':""}${canRecenter?`<button class="screen-btn map-tool" type="button" data-action="center" aria-label="Recenter map" aria-pressed="${s.centered}">${ico("target")}</button>`:""}</div></div></div>`;
  if(el!==live) for(const button of el.querySelectorAll("button")){button.tabIndex=-1;button.disabled=true;}
}

function sync() {
  const active = document.activeElement;
  display(live,state);
  for(const button of document.querySelectorAll("[data-gear],[data-light],[data-signal],[data-size]:is(button)")) {
    const on=button.dataset.gear===state.gear||button.dataset.light===(state.night?"night":"day")||
      ("signal" in button.dataset&&button.dataset.signal===(state.signal==="lost"?"lost":"good"))||button.dataset.size===state.size;
    button.setAttribute("aria-pressed",String(on));
  }
  if(active&&active.closest("#live")) {
    const key=active.dataset.action?"action":"route";
    const replacement=live.querySelector('[data-'+key+'="'+active.dataset[key]+'"]');
    if(replacement&&!replacement.disabled) replacement.focus({preventScroll:true});
  }
}

live.addEventListener("click",event=>{
  const button=event.target.closest("button");
  if(!button) return;
  if("route" in button.dataset&&state.gear==="park") state.route=Number(button.dataset.route);
  switch(button.dataset.action) {
    case "start":
      if(state.gear==="park") {state.gear="drive";state.active=true;}
      break;
    case "voice": state.voice=!state.voice; break;
    case "end": state.active=false; break;
    case "center": state.centered=!state.centered; break;
  }
  sync();
});
document.querySelector(".bench-controls").addEventListener("click",event=>{
  const button=event.target.closest("button");
  if(!button) return;
  if(button.dataset.gear) state.gear=button.dataset.gear;
  if(button.dataset.light) state.night=button.dataset.light==="night";
  if(button.dataset.size) state.size=button.dataset.size;
  if(button.dataset.signal){
    clearTimeout(recoveryTimer);
    if(button.dataset.signal==="lost"){
      state.signal="lost";
    }else if(state.signal!=="good"){
      state.signal="restore";
      recoveryTimer=setTimeout(()=>{state.signal="good";sync();},duration);
    }
  }
  sync();
});

const params=new URLSearchParams(location.search);
if(params.get("state")==="park") state.gear="park";
if(params.get("state")==="loss"){
  state.night=true;
  state.signal="lost";
}
if(params.get("lighting")==="night") state.night=true;
sync();
display(document.getElementById("park-study"),{...state,gear:"park",night:false,signal:"good",size:"17",route:0});
display(document.getElementById("loss-study"),{...state,gear:"drive",night:true,signal:"lost",size:"17",route:0});

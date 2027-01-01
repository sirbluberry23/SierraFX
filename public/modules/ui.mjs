const glyphs={
 mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v2a7 7 0 1 0 14 0v-2M12 19v3',
 send:'M4 12h16m-7-7 7 7-7 7', upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
 info:'M21 12A9 9 0 1 1 3 12a9 9 0 0 1 18 0M12 11v5m0-4h-1m1-4v.25',
 folder:'M2 18V5h7l2 3h9v3M3 19l2-8h17l-2 8z',
 download:'M12 15V3m-5 7 5 5 5-5M4 16v4h16v-4',
 spark:'M10 5C9 11 8 12 2 13c6 1 7 2 8 8 1-6 2-7 8-8-6-1-7-2-8-8ZM18 2v6m-3-3h6',
 plus:'M12 5v14 M5 12h14', down:'m6 9 6 6 6-6', close:'m6 6 12 12M6 18 18 6', check:'m5 12 4 4L19 6',
 reset:'M3 10a9 9 0 1 1 2 8M3 4v7h7', tune:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
 play:'M6 4.5Q6 3 7.5 4l12 7q1.5 1 0 2l-12 7Q6 21 6 19.5Z',stop:'M5 5h14v14H5z',
 wave:'M2 10v4m4-8v12m4-16v20m4-15v10m4-13v16m4-10v4',
 spec:'M3 4h4m4 0h4m3 0h3M3 8h9m3 0h6M3 12h3m4 0h10M3 16h9m4 0h5M3 20h5m3 0h6m3 0h1',
 diff:'M5 6h15l-3-3m3 3-3 3M19 18H4l3 3m-3-3 3-3',dice:'M4 3h16a1 1 0 011 1v16a1 1 0 01-1 1H4a1 1 0 01-1-1V4a1 1 0 011-1M7 7h.7m8.6 0h.7M11.8 12h.6M7 17h.7m8.6 0h.7',
 code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',copy:'M8 8h12v13H8zM4 16H3V3h12v1',
 layers:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5M2 16l10 5 10-5',
 stack:'M7 7v10M3 10v4M11 4v16M15 7v10M19 9v6M23 10v4',
 loop:'M4 10V8a3 3 0 0 1 3-3h13m-3-3 3 3-3 3M20 14v2a3 3 0 0 1-3 3H4m3-3-3 3 3 3',
 bolt:'M13 2 4 14h7l-1 8 10-13h-8z',
 latch:'M5 11V8a7 7 0 0 1 14 0v3M4 11h16v10H4zM12 15v2',
 boot:'M4 4h6l2 8 8 3a3 3 0 0 1 1 5H3V4zM4 16h6m-4-8h4',
 door:'M4 20V4h16v16M12 4v16M2 20h20m-13-7v-2m6 2v-2',glass:'M6 3h12l1 6a7 7 0 1 1-14 0zM12 16v5m-4 0h8M5 9h14',
 cursor:'m4 4 6 16 3-7 7-3zM14 14l6 6',
 volume:'M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 file:'M5 3h9l5 5v13H5z M14 3v6h5 M9 14h6m-6 3h4'
};
export const icon=(name,n=18)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" fill="'+(['play','stop'].includes(name)?'currentColor':'none')+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(name==='dice'?2.3:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[name]+'"/></svg>';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const button=(id,g,name,cl='btn',sz=17)=>'<button id="'+id+'" type="button" title="'+esc(name)+'" aria-label="'+esc(name)+'" class="'+cl+'">'+icon(g,sz)+(cl.includes('icon')?'':esc(name))+'</button>';
export const prompts=[
  ['latch','Steel latch','A heavy steel latch snaps shut in a small tiled room. Two distinct clicks, a solid thunk and a short metallic ring.'],
  ['door','Airlock','A sci-fi airlock retracts. Pressure releases in a quick hiss, a servo slides upward, then a deep locking clunk.'],
  ['boot','Gravel step','One boot crunches down on loose gravel. A dull heel strike, then tiny sharp stones shifting at different times. Outdoors, very dry.'],
  ['glass','Glass tap','A fingernail taps a thin glass tumbler. A sharp tick and a delicate, uneven glass resonance that quickly fades.'],
  ['cursor','UI pop','A tactile soft pop for opening a menu. Short and warm, a rounded click with a subtle springy upward flick, under a third of a second.']
];
const take=i=>`<article class="take" id="take${i}" data-index="${i}">
 <div class="takeTop">
  <button class="takeName" id="choose${i}" aria-pressed="${i===1}"><b>${'AB'[i]}</b>${['First pass','Refined'][i]}</button>
  <div class="takeActions">
   <span class="use" title="Selected">${icon('check',16)}<span class="sr">Selected</span></span>
   <span class="length" id="length${i}"></span>
   ${button('wav'+i,'download','Download take '+'AB'[i],'icon',17)}
  </div>
 </div>
 <div class="sound"><button class="listen" aria-label="Play take ${'AB'[i]}" id="play${i}">${icon('play',21)}</button>
 <div class="graph"><canvas role="img" id="plot${i}" aria-label="Take ${'AB'[i]} waveform"></canvas><div class="cursor" hidden></div><div class="waiting" hidden></div></div>
 </div>
 <div class="stats" id="stats${i}" hidden></div></article>`;
export const macro=(key,label,initial=50)=>`<label class="macro"><span>${label}<output for="${key}" id="${key}Out">${initial}%</output></span><input id="${key}" type="range" min="0" max="100" step="1" value="${initial}"></label>`;
export const markup=`
<header><nav>
 <div class="identity"><div class="brand"><img src="/favicon.svg" width="39" height="36" alt="">SierraFX</div><em>Sound design with Gemini.</em></div>
 <div class="actions">${button('examples','volume','Sound examples','sub',18)}${button('import','folder','Open session','sub',18)}${button('guide','info','How it works','icon',19)}${button('export','download','Export','btn',17)}
 <input type="file" hidden id="json" accept=".json,application/json"></div>
</nav></header>
<main>
 <h1>Describe any sound. <b>Hear it.</b> <span>Edit every layer.</span></h1>
 <section aria-label="Sound design prompt">
  <div id="promptbox">
   <div class="promptInput">
    <textarea aria-label="Describe a sound effect" rows="2" maxlength="900" spellcheck="false" id="prompt" placeholder="What should it sound like?"></textarea>
    <button id="clearPrompt" type="button" class="icon" title="Clear prompt (Esc)" aria-label="Clear prompt" hidden>${icon('close',19)}</button>
   </div>
   <div id="reference" hidden></div>
   <div class="createActions">
    <div class="modelmenu">
     <span id="connection" class="status" role="status"><span class="sr">Connecting…</span></span>
     <select id="model" autocomplete="off" aria-label="Gemini model" title="Model for new generations. Live requests use API credits. Playback is local."><option value="neon" selected>Gemini Neon</option><option value="carbon">Gemini Carbon</option><option value="auto">Auto · Lite + Helium</option><option value="helium">Helium</option><option value="quick">3.1 Flash-Lite</option></select>${icon('down',15)}
    </div>
    <div class="audioActions">
     ${button('record','mic','Record a reference','icon',19)}${button('attach','upload','Upload reference audio','icon',18)}
     ${button('ideas','dice','Prompt ideas','sub',18)}
     <input type="file" hidden id="audioFile" accept="audio/*">
    </div>
    ${button('create','spark','Generate & refine','primary',19)}
   </div>
  </div>
  <div class="notes" id="progress" role="status" hidden><div class="analysis">${icon('spark',18)}<div><b id="notetitle"></b> <span id="comment"></span></div></div></div>
  <div id="error" hidden role="alert"></div>
 </section>

 <div class="row compare">
  <div class="flex"><h2 id="soundtitle">Sci-Fi Airlock Seal</h2><span id="source" class="tag">Saved example</span></div>
  <div class="viewTools">
    ${button('pair','play','Play both','sub',15)}
    ${button('diff','diff','View changes','sub',16)}
    <details id="display"><summary aria-label="Display options" title="Display options">${icon('tune',18)}<span>Display</span>${icon('down',14)}</summary>
      <div class="displayMenu">
       <button id="wave" aria-pressed="true">${icon('wave',17)}Waveform${icon('check',16)}</button>
       <button id="spectrum" aria-pressed="false">${icon('spec',17)}Spectrogram${icon('check',16)}</button>
       <button id="meters" aria-pressed="false">${icon('tune',17)}Meters${icon('check',16)}</button>
      </div>
    </details>
  </div>
 </div>
 <div class="takes">${take(0)}${take(1)}</div>
 <section class="mix" aria-label="Sound controls">
  <div class="row controls"><div class="flex"><h2><button id="tune" aria-expanded="false" aria-controls="tuning">Fine-tune <span id="target">B</span>${icon('down',18)}</button></h2>${button('undo','reset','Reset edits','icon',16)}</div>
   <div class="actions">${button('variations','stack','Play 5 variations','sub',17)}${button('edit','layers','Edit layers','btn',17)}</div></div>
  <div id="tuning" hidden>
  <div class="renderChoice"><label for="renderer">Engine</label><select id="renderer" aria-describedby="engineHelp"><option value="v3">V3</option><option value="classic">Classic</option></select><span id="engineHelp"></span></div>
  <div id="controls">${macro('hardness','Hardness')}${macro('space','Room size')}${macro('tightness','Tightness')}</div>
  <div class="feedback"><input id="feedback" type="text" maxlength="500" placeholder="Ask Gemini for changes, like a shorter ring…" aria-label="Refinement instructions">
   ${button('again','loop','Refine selection','btn')}</div>
  </div>
 </section>
</main>
<dialog id="dialog" aria-labelledby="modalTitle"><div class="modalHead"><h2 id="modalTitle"></h2>${button('dismiss','close','Close','icon',21)}</div><div id="body"></div></dialog>
<div id="toast" hidden role="status"></div><div class="sr" aria-live="polite" id="announce"></div>
`;

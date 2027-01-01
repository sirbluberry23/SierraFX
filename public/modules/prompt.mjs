// The prompt is a new draft. Clearing it never changes the currently playing session.
export function bindPrompt(input,clear,announce,resetError){
  function sync(){
    clear.hidden=!input.value.length;
  }
  function write(value,focus=false){
    input.value=value;
    input.scrollTop=0;
    sync();
    if(focus){input.focus();resetError()}
  }
  function empty(){
    if(input.disabled||!input.value)return;
    const old=input.value;
    write('',true);
    announce('Prompt cleared',()=>{if(!input.disabled&&!input.value)write(old,true)});
  }
  clear.onclick=empty;
  input.addEventListener('input',sync);
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.isComposing&&input.value){
      e.preventDefault();empty();
    }
  });
  sync();
  return write;
}

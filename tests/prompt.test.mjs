import {test} from "node:test";
import assert from "node:assert/strict";
import {bindPrompt} from "../public/modules/prompt.mjs";
import {markup} from "../public/modules/ui.mjs";

function fixture(){
  const input=Object.assign(new EventTarget(),{value:"",scrollTop:0,focus(){this.focused=true}});
  const clear={};
  const state={input,clear};
  state.write=bindPrompt(input,clear,(message,undo)=>{state.undo=undo;state.message=message},()=>{});
  return state;
}
test("starts with a blank composer and secondary controls folded away",()=>{
  assert.match(markup,/id="prompt"[^>]*><\/textarea>/);
  assert.match(markup,/id="clearPrompt"[^>]*hidden/);
  assert.match(markup,/id="tuning" hidden/);
  assert.match(markup,/id="display"><summary/);
  assert.doesNotMatch(markup,/class="presets"|<footer|Vault demo|Blind test|16-bit WAV|<kbd>/);
});
test("keyboard input shows Clear, clearing returns focus and undo restores multiline text",()=>{
  const {input,clear}=fixture();
  assert.ok(clear.hidden);
  input.value="wind"; input.dispatchEvent(new Event('input'));assert.equal(clear.hidden,false);
  input.value=""; input.dispatchEvent(new Event('input'));assert.equal(clear.hidden,true);
  const st=fixture();
  const copy="  Steel bolt\nsecond contact  ";
  st.write(copy);assert.equal(st.clear.hidden,false);st.clear.onclick();
  assert.equal(st.input.value,"");assert.equal(st.clear.hidden,true);assert.ok(st.input.focused);
  st.undo();assert.equal(st.input.value,copy);assert.equal(st.clear.hidden,false);
});
test("Escape skips composition, and an old undo cannot overwrite a new draft",()=>{
  const state=fixture();
  const escape=(isComposing=false)=>state.input.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{key:'Escape',isComposing}));
  state.write('original');escape(true);assert.equal(state.input.value,'original');
  state.input.disabled=true;escape();assert.equal(state.input.value,'original');
  state.input.disabled=false;escape();assert.equal(state.input.value,'');
  state.write('new');state.undo();assert.equal(state.input.value,'new');
});

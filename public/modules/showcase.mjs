// A saved example is always drawn from the two actual requests, including
// their receipts. The historical third pass belongs to the listening test.
import {trials} from './trials.mjs';

export function neonExample(id='airlock'){
  const {neon}=trials.find(t=>t.id===id);
  const {passes,takes,model,prompt,intent,note,feedback}=neon;
  return {
    foleyloop:1,model,prompt,intent,note,feedback,selected:1,
    passes:passes.slice(0,2),takes:takes.slice(0,2)
  };
}

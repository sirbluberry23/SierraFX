// Make one uninterrupted Web Audio buffer. The transport clock drives both cursors.
export function makePair(first,second,rate=44100){
  const gap=Math.round(.25*rate), startB=first.length+gap;
  const samples=new Float32Array(startB+second.length);
  samples.set(first); samples.set(second,startB);
  function position(fraction){
    const at=fraction*samples.length;
    if(at<first.length)return [0,at/first.length];
    if(at<startB)return [-1,0];
    return [1,Math.min(1,(at-startB)/second.length)];
  }
  return {samples,position};
}

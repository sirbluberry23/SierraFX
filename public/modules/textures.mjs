// Original local studies for the three new V3 motions. No stored AI receipts.
function voice(label, kind, material, motion, start, gain, attack, decay, frequency, endFrequency, q, texture) {
  return {label, kind, material, motion, start, gain, attack, decay, frequency, endFrequency, q, texture};
}
export const textures = [
  {
    prompt:'A water droplet falls into a deep ceramic basin. One hollow plink, a small splash, then a tiny answering drip.',
    patch:{name:'Water · Basin drip',duration:.84,room:.31,drive:.045,layers:[
      voice('Drop cavity','noise','pink','water',0,.73,.001,.21,630,875,5.9,.045),
      voice('Splash crown','noise','white','water',.012,.29,.002,.112,1460,1710,2.3,.36),
      voice('Return drop','noise','brown','water',.243,.32,.0009,.166,1240,1860,3.8,.02)
    ]}
  },
  {
    prompt:'A single smooth gust rushes past an open window, swells into a faint whistle and falls away.',
    patch:{name:'Wind · Window gust',duration:2.12,room:.14,drive:.075,layers:[
      voice('Low pressure','noise','brown','wind',0,.53,.68,1.27,170,398,1.2,.55),
      voice('Passing air','noise','pink','wind',.12,.55,.54,1.1,610,1300,.84,.34),
      voice('Window gap','noise','white','wind',.44,.16,.35,.84,1360,710,7.1,.11)
    ]}
  },
  {
    prompt:'A single rounded, glassy menu pop with a rising center and a tiny, bright leading click. No room tail.',
    patch:{name:'Tone · Soft UI pop',duration:.286,room:0,drive:.02,layers:[
      voice('Round body','fm','sine','tone',0,.55,.003,.158,340,930,1.8,.08),
      voice('Surface','fm','sine','tone',.001,.19,.002,.095,782,1820,1.1,.2),
      voice('Leading edge','fm','sine','tone',0,.095,.0005,.014,1760,620,.87,.1)
    ]}
  }
];

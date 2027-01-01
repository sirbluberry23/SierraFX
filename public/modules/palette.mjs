// Shared by the Gemini adapter, the session reader and the layer editor.
// A missing motion is the same as auto for sessions made before engine v2.
export const materials = {
  modal: ['metal','glass','wood','stone','plastic','ceramic'],
  noise: ['white','pink','brown'],
  fm: ['sine']
};
export const motions = {
  modal: ['auto'],
  noise: ['auto','cloth','gravel','scrape','air','motor','wind','water'],
  fm: ['auto','motor','tone']
};
export function validSource({kind, material, motion = 'auto'}) {
  return typeof kind === 'string' && Object.hasOwn(materials,kind) &&
    materials[kind].includes(material) && motions[kind].includes(motion);
}

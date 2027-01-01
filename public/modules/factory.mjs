// Original sound designs. All timings in seconds.
export const latch = {
  name: 'Steel latch',
  duration: 0.92,
  room: 0.23,
  drive: 0.31,
  layers: [
    {
      kind: 'modal', material: 'metal', label: 'Pawl release',
      start: 0, gain: 0.55, attack: 0.0004, decay: 0.19,
      frequency: 1360, endFrequency: 1340, q: 3.8, texture: 0.86
    },
    {
      kind: 'noise', material: 'pink', label: 'Bolt sliding',
      start: 0.006, gain: 0.38, attack: 0.066, decay: 0.145,
      frequency: 980, endFrequency: 5200, q: 1.28, texture: 0.88
    },
    {
      kind: 'noise', material: 'white', label: 'Contact snap',
      start: 0.147, gain: 0.89, attack: 0.0002, decay: 0.046,
      frequency: 7300, endFrequency: 3500, q: 0.92, texture: 0.52
    },
    {
      kind: 'fm', material: 'sine', label: 'Frame impact',
      start: 0.148, gain: 0.77, attack: 0.0009, decay: 0.105,
      frequency: 274, endFrequency: 93, q: 1.1, texture: 0.56
    },
    {
      kind: 'modal', material: 'metal', label: 'Steel keeper',
      start: 0.149, gain: 0.82, attack: 0.00035, decay: 0.42,
      frequency: 697, endFrequency: 692, q: 5.9, texture: 0.77
    },
    {
      kind: 'modal', material: 'metal', label: 'Spring rebound',
      start: 0.195, gain: 0.27, attack: 0.0003, decay: 0.32,
      frequency: 1873, endFrequency: 1860, q: 4.4, texture: 0.63
    }
  ]
};

export const airlock = {
  name: 'Airlock',
  duration: 2.48,
  room: 0.49,
  drive: 0.34,
  layers: [
    {
      kind: 'modal', material: 'metal', label: 'Lock disengages',
      start: 0, gain: 0.68, attack: 0.0009, decay: 0.31,
      frequency: 464, endFrequency: 449, q: 4.7, texture: 0.76
    },
    {
      kind: 'fm', material: 'sine', label: 'Solenoid kick',
      start: 0.004, gain: 0.83, attack: 0.002, decay: 0.24,
      frequency: 182, endFrequency: 61, q: 1.35, texture: 0.37
    },
    {
      kind: 'noise', material: 'white', label: 'Pressure relief',
      start: 0.081, gain: 0.62, attack: 0.023, decay: 0.96,
      frequency: 7180, endFrequency: 970, q: 0.82, texture: 0.25
    },
    {
      kind: 'noise', material: 'pink', label: 'Sliding seal',
      start: 0.275, gain: 0.63, attack: 0.38, decay: 1.04,
      frequency: 645, endFrequency: 2930, q: 0.88, texture: 0.48
    },
    {
      kind: 'fm', material: 'sine', label: 'Drive motor',
      start: 0.31, gain: 0.31, attack: 0.23, decay: 1.31,
      frequency: 123, endFrequency: 264, q: 1.9, texture: 0.41
    },
    {
      kind: 'noise', material: 'brown', label: 'Piston brake',
      start: 1.013, gain: 0.75, attack: 0.133, decay: 0.35,
      frequency: 530, endFrequency: 104, q: 0.79, texture: 0.61
    },
    {
      kind: 'modal', material: 'metal', label: 'Bulkhead stop',
      start: 1.203, gain: 0.86, attack: 0.001, decay: 0.83,
      frequency: 231, endFrequency: 226, q: 5.1, texture: 0.79
    },
    {
      kind: 'noise', material: 'white', label: 'Final vent',
      start: 1.248, gain: 0.41, attack: 0.009, decay: 0.62,
      frequency: 4010, endFrequency: 1620, q: 1.22, texture: 0.32
    }
  ]
};

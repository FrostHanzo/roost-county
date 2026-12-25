// Roost County: the stunt book. Two stunt buttons (1 and 2) with a direction, and a trick button that changes what they do.
// d: which way the stick is held, b: the buttons. pose: where each part of the rider goes, measured from the machine.
const STUNTS = (() => {
  const S = {}, add = (id, b, d, name, pts, sp, pose, o = {}) => { S[id] = { name, pts, sp, pose, combo: [b, d], ...o }; }, both = (n, x, y, z) => ({ [n + 'l']: [x, y, z], [n + 'r']: [-x, y, z] });
  // button 1
  add('double', '1', 'up', 'Double can', 240, 3.6, { pelvis: [.16, 1.24, -.16], fl: [.92, 1.12, .3], fr: [.72, 1.3, .52] });
  add('grab', '1', 'right', 'Double grab', 420, 2.5, { pelvis: [0, 1.5, -1.0], chest: [0, 1.46, -.58], ...both('h', .15, .98, -.42), ...both('f', .13, 1.6, -1.85) });
  add('hart', '1', 'down', 'Hart attack', 460, 2.4, { pelvis: [0, 1.82, -.42], chest: [0, 1.42, -.12], hl: [.12, .99, -.4], fl: [.13, 2.6, -.72], fr: [-.1, 2.55, -.9] });
  add('clicker', '1', 'left', 'Heel clicker', 280, 3.4, { fl: [.05, 1.5, .7], fr: [-.05, 1.5, .7], pelvis: [0, 1.25, -.35], chest: [0, 1.6, -.2, .7] });
  // button 2
  add('nohand', '2', 'up', 'No-hander', 160, 4.2, { hl: [.78, 1.95, -.1], hr: [-.78, 1.95, -.1], chest: [0, 1.62, -.16, .8] }, { land: true });
  add('nac', '2', 'right', 'Nac-nac', 220, 3.6, { pelvis: [.2, 1.24, -.26], fr: [.72, .98, -.6], chest: [.16, 1.55, .0] });
  add('cancan', '2', 'down', 'Can-can', 200, 3.6, { fr: [.62, 1.12, .55], pelvis: [-.12, 1.25, -.2] });
  add('taunt', '2', 'left', 'Fist pump', 140, 4.4, { hr: [-.42, 2.25, .12] }, { land: true, move: (t, p) => { p.hr[1] += Math.sin(t * 14) * .14; } });
  // trick + 1
  add('cordova', 'T1', 'up', 'Cordova', 480, 2.5, { ...both('f', .2, 1.12, .42), pelvis: [0, 1.6, -.08], chest: [0, 1.72, -.42] });
  add('pendulum', 'T1', 'right', 'Pendulum', 440, 2.6, { pelvis: [-.62, 1.3, -.42], chest: [-.2, 1.45, -.02], fl: [-1.2, 1.35, -1.0], fr: [-1.32, 1.12, -.86] });
  add('tsunami', 'T1', 'down', 'Tsunami', 560, 2.2, { pelvis: [0, 2.05, .0], chest: [0, 1.62, .12], ...both('f', .1, 2.72, -.52) });
  add('rodeo', 'T1', 'left', 'Rodeo', 380, 2.9, { hr: [-.62, 2.1, -.3], fl: [.66, 1.3, .62], fr: [-.66, 1.3, .62], pelvis: [0, 1.26, -.28], chest: [0, 1.62, -.2] }, { move: (t, p) => { p.hr[0] += Math.sin(t * 9) * .2; p.hr[2] += Math.cos(t * 9) * .2; } });
  // trick + 2
  add('indian', 'T2', 'up', 'Indian air', 460, 2.5, { pelvis: [.1, 1.55, -.62], chest: [.04, 1.48, -.14], fl: [-.5, 1.72, -1.3], fr: [.62, 1.62, -1.2] });
  add('ninja', 'T2', 'right', 'Ninja nac', 400, 2.8, { pelvis: [.22, 1.28, -.3], fr: [.78, 1.0, -.62], hr: [-.55, 1.85, -.35], chest: [.12, 1.6, -.06] });
  add('nofoot', 'T2', 'down', 'No-footer', 180, 3.9, { fl: [.86, .98, .18], fr: [-.86, .98, .18], pelvis: [0, 1.14, -.24] }, { land: true });
  add('wrap', 'T2', 'left', 'Saran wrap', 430, 2.6, { pelvis: [-.05, 1.28, -.3], chest: [0, 1.64, -.2], fl: [-.18, 1.52, .5], fr: [-.72, 1.3, .3], hl: [.62, 1.9, .05] });
  // 1 + 2
  add('cliff', '12', 'up', 'Cliffhanger', 620, 2.2, { ...both('f', .26, 1.1, .38), pelvis: [0, 1.86, .12], chest: [0, 2.34, .02], ...both('h', .5, 2.86, .1) });
  add('lazy', '12', 'right', 'Lazyboy', 540, 2.3, { ...both('f', .22, 1.18, .46), pelvis: [0, 1.17, -.3], chest: [0, 1.24, -.78], ...both('h', .58, 1.36, -1.05) });
  add('shaolin', '12', 'down', 'Shaolin', 500, 2.4, { pelvis: [0, 1.42, .02], chest: [0, 1.72, -.24], fl: [.72, 1.62, .55], fr: [-.72, 1.62, .55] });
  add('rock', '12', 'left', 'Rock solid', 700, 2.0, { pelvis: [0, 1.7, -.85], chest: [0, 1.66, -.38], ...both('h', .62, 1.82, -.1), ...both('f', .14, 1.74, -1.7) });
  // trick + 1 + 2
  add('stretch', 'T12', 'up', 'Superman', 380, 2.8, { pelvis: [0, 1.5, -.72], chest: [0, 1.5, -.22], fl: [.12, 1.62, -1.55], fr: [-.12, 1.62, -1.55] });
  add('kiss', 'T12', 'right', 'Kiss of death', 720, 1.9, { pelvis: [0, 2.08, .2], chest: [0, 1.6, .22], ...both('f', .09, 2.94, .16) });
  add('seat', 'T12', 'down', 'Superman seat grab', 600, 2.1, { pelvis: [0, 1.48, -.94], chest: [0, 1.44, -.5], hl: [.14, .99, -.42], hr: [-.6, 1.66, -.1], fl: [.12, 1.6, -1.78], fr: [-.12, 1.6, -1.78] });
  add('catwalk', 'T12', 'left', 'Catwalk', 640, 2.1, { pelvis: [0, 1.72, -.62], chest: [0, 1.52, -.16], fl: [.12, 1.35, -1.25], fr: [-.12, 1.35, -1.25] }, { move: (t, p) => { const a = Math.sin(t * 11); p.fl[2] += a * .34; p.fr[2] -= a * .34; p.fl[1] += Math.max(0, -a) * .3; p.fr[1] += Math.max(0, a) * .3; } });
  return S;
})();
const STUNT_AT = {}; for (const k in STUNTS) STUNT_AT[STUNTS[k].combo.join(' ')] = k;
// turns held buttons and flicks of the stick into a stunt, a flip or a 360
const makeStuntPad = () => {
  const P = { held: 0, last: '', lastT: 0, now: 0 };
  P.read = (dt, x, y, b1, b2, mod, pre, air) => { // x: right is +, y: down is +
    P.now += dt; const dir = Math.max(Math.abs(x), Math.abs(y)) < .5 ? '' : Math.abs(y) >= Math.abs(x) ? (y > 0 ? 'down' : 'up') : x > 0 ? 'right' : 'left', out = { trick: null, move: null, busy: b1 || b2 || mod };
    P.load = mod || pre ? .35 : Math.max(0, (P.load || 0) - dt); if (dir && dir !== P.last) { const pair = P.now - P.lastT < .8 ? P.last + '>' + dir : ''; if (P.load > 0 && !b1 && !b2 && (air || /up|down/.test(dir))) out.move = { 'up>down': 'back', 'down>up': 'front', 'left>right': 'spinr', 'right>left': 'spinl' }[pair] || null; P.last = out.move ? '' : dir; P.lastT = P.now; } else if (dir) P.lastT = P.now;
    if (b1 || b2) { P.held += dt; const b = (mod ? 'T' : '') + (b1 ? '1' : '') + (b2 ? '2' : ''); if (P.held > .05) out.trick = dir ? STUNT_AT[b + ' ' + dir] : P.held > .16 ? STUNT_AT[b + ' ' + (b1 && !b2 && !mod ? 'left' : 'up')] : null; } else P.held = 0; return out;
  }; return P;
};

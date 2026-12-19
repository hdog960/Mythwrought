// Original procedural mono SFX; no samples, timers, network or AudioContext.
// Build once per host audio lifetime; playback borrows the cached PCM.
const groups = Object.freeze(['stone','soil','wood','snow','neutral']);
const kinds = Object.freeze(['break','place','footstep']);
const variants = 3;
export const SFX_SAMPLE_RATE = 24000;
export const SFX_PEAK = .55;
export const SFX_MAX_BYTES = 1048576;
// duration (seconds), lowpass Hz, resonant frequency, noise/tone mix.
const profiles = Object.freeze({
  stone:[.14,4600,690,.68], soil:[.15,900,115,.90],
  wood:[.13,1700,245,.43], snow:[.19,2900,95,.97],
  neutral:[.12,1800,180,.75]
});
const nameGroups = new Map([
  ['stone',['stone','deepstone','ore','mountain slate','weathered scree','pale ridge gneiss',
    'alpine granite','alpine slate','alpine banded gneiss','alpine weathered scree']],
  ['soil',['earth','grass','aether woodland loam','deep woodland peat','moonlit woodland moss',
    'winter conifer needles','alpine loam','alpine meadow grass']],
  ['wood',['timber','aether bark','alpine dwarf pine trunk']],
  ['snow',['alpine snow','snow-laden conifer needles']]
].flatMap(([group,names])=>names.map(name=>[name,group])));
// Host injects existing BLOCK_NAMES (or an equivalent read-only lookup).
// Exact names only: unfamiliar blocks, leaves and unknown overlays stay neutral.
export function createMaterialResolver(blockNames) {
  return id=>{
    if (!Number.isSafeInteger(id) || id<0 || !blockNames || !Object.hasOwn(blockNames,id)) return 'neutral';
    try {
      const name=blockNames[id];
      return typeof name==='string' ? nameGroups.get(name.trim().toLowerCase())??'neutral' : 'neutral';
    } catch { return 'neutral'; }
  };
}
function hash(s) {
  let h=2166136261;
  for (let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619);
  return h>>>0;
}
function noiseGenerator(seed) {
  let x=seed||1;
  return ()=>{ x^=x<<13; x^=x>>>17; x^=x<<5; return (x>>>0)/2147483648-1; };
}
function synth(kind,material,variant) {
  const rate=SFX_SAMPLE_RATE, rand=noiseGenerator(hash(`${kind}:${material}:${variant}`));
  const [base,cutoff,freq,mix]=profiles[material];
  const duration=kind==='break'?base*1.12:kind==='place'?base*.66:kind==='footstep'?base:
    kind==='denied'?.095:.11;
  const n=Math.ceil(duration*rate), pcm=new Float32Array(n);
  const pitch=1+rand()*.09, low=1-Math.exp(-2*Math.PI*cutoff/rate);
  let filtered=0,slow=0,peak=0;
  for (let i=0;i<n;i++) {
    const t=i/rate,u=i/(n-1),white=rand();
    filtered+=low*(white-filtered); slow+=.025*(white-slow);
    const edge=Math.min(1,i/72,(n-1-i)/144);
    const env=edge*(1-u)**2;
    let value;
    if (kind==='denied') {
      // Short, subdued two-part falling signal, distinct from a success click.
      const hz=t<.045?310:205;
      const phase=t<.045?310*t:310*.045+hz*(t-.045);
      const gate=Math.min(1,Math.abs(t-.045)/.006);
      value=.65*Math.sin(2*Math.PI*phase*pitch)*env*gate;
    } else if (kind==='interaction') {
      value=(.6*Math.sin(2*Math.PI*520*pitch*t)+.22*Math.sin(2*Math.PI*780*pitch*t)+.12*filtered)*env;
    } else {
      const f=freq*pitch*(kind==='place'?.68:kind==='footstep'?.76:1);
      const tone=Math.sin(2*Math.PI*f*t)*Math.exp(-t*32)+.25*Math.sin(2*Math.PI*f*2.13*t)*Math.exp(-t*57);
      const texture=material==='snow'?(filtered-slow)*(.65+.35*Math.sin(2*Math.PI*41*t)**2):filtered;
      const transient=kind==='break'?(1+.28*Math.sin(2*Math.PI*67*t)**2):
        kind==='footstep'?.7+.3*Math.sin(Math.PI*u):1;
      value=(mix*texture*transient+(1-mix)*tone)*env;
    }
    pcm[i]=value; peak=Math.max(peak,Math.abs(value));
  }
  // Per-cue ceiling leaves headroom for the bounded mixer; not a mix guarantee.
  const target=kind==='footstep'?.38:kind==='denied'?.30:kind==='place'?.44:SFX_PEAK;
  for (let i=0;i<n;i++) pcm[i]*=target/Math.max(peak,1e-9);
  return pcm;
}
export function createSoundBank() {
  const entries=new Map(); let bytes=0;
  for (const kind of [...kinds,'denied','interaction']) {
    for (const group of kinds.includes(kind)?groups:['neutral']) {
      for (let v=0;v<variants;v++) {
        const key=`${kind}:${group}:${v}`, pcm=synth(kind,group,v);
        bytes+=pcm.byteLength;
        if (bytes>SFX_MAX_BYTES) throw new RangeError('SFX bank budget exceeded');
        entries.set(key,Object.freeze({key,sampleRate:SFX_SAMPLE_RATE,pcm}));
      }
    }
  }
  function select(event) {
    if (!event || event.version!==1 || typeof event.id!=='string' ||
        !/^[A-Za-z0-9:_-]{1,96}$/.test(event.id)) return null;
    const {kind}=event;
    if (!kinds.includes(kind)&&kind!=='denied'&&kind!=='interaction') return null;
    const group=kinds.includes(kind)&&groups.includes(event.material)?event.material:'neutral';
    return entries.get(`${kind}:${group}:${hash(event.id)%variants}`);
  }
  return Object.freeze({select,bytes,size:entries.size,entries:()=>entries.values()});
}

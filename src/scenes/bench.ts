// The workbench: dismantle, repair, clean, reassemble and test.

import { type C, outlineOf, rrc, text, pill, hand, guideFinger, clamp, dist, shapeBounds, rng, sparkleShape, rgba } from '../core/draw';
import { view, ctx as mainCtx } from '../core/view';
import { tween, animate, wait, ease, cancelTag, follow } from '../core/tween';
import { sfx, haptic } from '../core/audio';
import { emit, toast, stepHeart, stepError } from '../core/fx';
import { t, tr } from '../core/i18n';
import type { Level, PuzzleSpec } from '../content/story';
import type { PartDef, DrawState } from '../content/device';
import { SCREW_R } from '../content/device';
import { drawMat, drawDish, drawScrewdriver, drawBrush, drawSponge, drawCloth, badge } from './desk';
import { makeGrime, apply, measure, clearAll, clearLayer, finishCoverage, trimLayer, drawGrime, worstFor, type GrimeFace, type Layer } from './grime';
import { CLEAN_GOAL, profileFor, recipeFor, stepDone, stepStart, stepProgress, stepKeys, drawSprayTool, type Step, type ToolArt } from './clean';
import { Minigame } from './minigames';

import { Bench3D } from '../three/bench3d';
import { skin } from '../content/skins';

const ASSEMBLY_GUIDE_DELAY = 15;

type DragKind = 'rotateClean' | 'part' | 'driver' | 'tool' | 'spin' | 'none';
const JOB_GLYPH: Partial<Record<PuzzleSpec['kind'], string>> = {
  insulate:'🛠',fault:'⚙', electronics: '🛠', service: '🛠', solder: '🔥', wire: '🔌', popit: '🫧', peel: '✨', blow: '💨', slime: '🟢', wind: '📼',
};

type Phase = 'apart' | 'repair' | 'clean' | 'rebuild' | 'done';


type Pt = { x: number; y: number };
/** What to do next, and where (see Bench.suggestion). */
interface Hint { at: Pt; grab?: Pt; dest?: Pt; flip?: boolean; from?: Pt; to?: Pt; tap?: Pt; dbl?: boolean; msg: string }

export interface RT {
  def: PartDef;
  state: 'in' | 'out';
  anim: boolean; // drawn from x/y/sc/rot instead of home
  /** Blend the carried part into the gadget's actual 3D orientation. */
  seated: number;
  x: number; y: number; sc: number; rot: number; lift: number; alpha: number;
  flipX: number;
  dirt: GrimeFace[] | null;
  /** 0..1 the shine sweeping over a part just cleaned (0 = none). */
  shine: number;
  /** It was dirty and is spotless now: it glints on the mat. */
  polished: boolean;
  /** Each dirty face's cleaning steps, in order (see scenes/clean.ts). */
  recipes: Step[][] | null;
  /** The step the current face is on. */
  stepI: number;
  dirtVer: number;
  side: number; // which dirt side is being cleaned
  broken: boolean;
  fixed: boolean;
  seen: boolean;
  wig: number;
  pop: number;
  /** Where the player put it on the mat (null = its tray slot). */
  spot: { x: number; y: number; rot: number } | null;
  /** Stacking order on the mat: higher lies on top. */
  tz: number;
}

export interface BenchHost {
  tutorial: boolean;
  apartGuideInterval?: 2 | 5;
  delayedAssembly?: boolean;
  guideDelay?: number;
  onDisassembled(): void;
  needsSupplies?: boolean;
  onComplete(): void;

}

interface Drag {
  kind: DragKind;
  /** Tap on a part that cannot come off yet: complain only if the finger did not turn the gadget. */
  blocked?: () => void;
  /** Tap a tray part to start work, or the selected tool to put it down. */
  tap?: () => void;
  rt?: RT;
  sx: number; sy: number; // pointer start
  ox: number; oy: number; // grab offset
  px: number; py: number; // last pointer
  /** Where the carried part is heading: it glides there, smoothing out uneven touch events. */
  tx?: number; ty?: number;
  moved: boolean;
  from: 'device' | 'tray';
}

/** How far above the finger a cleaning tool touches the part (design px). */
const ABOVE_FINGER = 40;

export class Bench {
  lightStarted=false;
  lightOn=false;
  L: Level;
  host: BenchHost;
  parts: RT[];
  phase: Phase = 'apart';
  viewSide: 'F' | 'B' = 'F';
  flipK = 1; // cos of the flip angle (double-tap flip)
  /** Fling speed in CSS pixels/second. Sample displacement once per frame
   * so browsers coalescing touch events give the same momentum. */
  spinVx = 0;
  spinVy = 0;
  spinDx = 0;
  spinDy = 0;
  spinAt = 0; // when the finger last moved
  time = 0;
  idle = 0;
  /** Seconds left of a hint the player asked for with the bulb. */
  hintT = 0;
  private assemblyWait=0;
  private get guideDelay(){return this.host.guideDelay ?? ASSEMBLY_GUIDE_DELAY;}
  private stalled=0;
  private bestCoverage=0;
  private rotateCue=0;
  private rotationTaught=false;
  private guidedPart?: RT;
  private resetAssemblyGuide(){
    this.assemblyWait=0;
    this.guidedPart=undefined;
    this.hintT=0;
  }
  private updateAssemblyGuide(dt:number){
    if(this.phase!=='rebuild' || this.driver.busy || this.mini)return;
    this.assemblyWait+=dt;
    if(!this.host.delayedAssembly)return;
    if(this.guidedPart || (this.assemblyWait < this.guideDelay && !this.hintT))return;
    // A wrong drop or a camera turn never resets the assembly timer.
    const ready=this.parts.filter(p=>!p.anim && this.canFit(p));
    this.guidedPart=ready.find(p=>p.def.kind!=='screw' && this.visibleOnSide(p))
      ?? ready.find(p=>p.def.kind!=='screw') ?? ready.find(p=>this.visibleOnSide(p)) ?? ready[0];
  }
  private showAssemblyGuide(p:RT){
    return !this.host.delayedAssembly || ((this.assemblyWait >= this.guideDelay || this.hintT>0) && p===this.guidedPart);
  }
  power = 0;
  powerTime = 0;
  private static readonly revealDuration=3;
  private revealZoom=1;
  private get revealBlend(){return ease.smooth(Math.min(1,this.powerTime/.78));}
  get revealTurn(){
    return .32*Math.sin(2*Math.PI*this.powerTime/Bench.revealDuration)*this.revealBlend;
  }
  private updateReveal(elapsed:number){
    this.powerTime=Math.min(Bench.revealDuration,this.powerTime+elapsed);
    this.power=ease.smooth(Math.min(1,this.powerTime*1.65));
    this.deviceZoom=this.revealZoom+(1.14-this.revealZoom)*this.revealBlend;
    if(this.powerTime>=Bench.revealDuration)this.complete();
  }
  // Only actual removals restart this clock. Rotating and zooming do not.
  private apartWait = 0;
  dishScrews = 0;
  mini: Minigame | null = null;

  focus: RT | null = null;
  toolPos = { x: 0, y: 0, rest: true, scrub: 0 };
  /** Where the finger wants the tool. The tool glides there, see glideTool(). */
  private toolAt = { x: 0, y: 0 };
  /** Finger travel not yet turned into rubbing: gliding must not make a stroke weaker. */
  private toolTravel = 0;
  private lastRub?: { x: number; y: number };
  mistakes = 0;
  private rack: ToolArt[] = [];
  private rackPage = 0;
  chosen: ToolArt|null = null;
  private rejectedUntil=0;
  private wrongOnce=false;
  /** Correct tool, kept independent of the player's selection. */
  tool: ToolArt = 'brush';
  /** 1 while a spray step's tool is held on the part. */
  spraying = 0;
  /** Seconds until the dirt is measured again while cleaning. */
  measureT = 0;
  /** What every layer was when the current step began (its progress bar). */
  /**
   * Where the tool in hand sits, seen from the spot it works on (radians): it comes in
   * from outside the part and points back at the spot, leaning up and away from the
   * controls below. Eased, so it swings round smoothly as the finger moves.
   */
  toolAim = -Math.PI / 4;
  /** Distance and time left over after distributing particles along a stroke. */
  rubPx = 0;
  sprayCount = 0;
  scrubPhase = 0;
  scrubR = rng(77);
  driver = { x: 0, y: 0, ang: 0.95, stand: 0, twist: 0, prog: 0, busy: false, held: false, rest: true };
  screw: RT | null = null;
  /** Height of the screw head above its seat in device units. */
  screwFeed = 0;
  drag: Drag = { kind: 'none', sx: 0, sy: 0, ox: 0, oy: 0, px: 0, py: 0, moved: false, from: 'device' };
  lastTap = { t: -1, x: 0, y: 0 };
  flying: { x: number; y: number; sc: number; turn: number; tilt: number }[] = [];
  completed = false;
  /** Last stacking order handed out on the mat. */
  topZ = 0;
  shake = 0;

  /** Repair jobs by part id: the main fault plus the level's extra hands-on tasks. */
  jobs = new Map<string, PuzzleSpec>();
  readonly materials = new Map<string, string>();

  constructor(level: Level, host: BenchHost) {
    this.L = level;
    this.host = host;
    this.jobs.set(level.broken, level.puzzle);
    for (const tk of level.tasks ?? []) this.jobs.set(tk.part, tk.puzzle);
    const r = rng(level.pay * 131 + level.device.id.length);
    this.parts = level.device.parts.map((def) => {
      const rt: RT = {
        def, state: 'in', anim: false, seated: 1, x: 0, y: 0, sc: 1, rot: 0, lift: 0, alpha: 1, flipX: 1,
        dirt: null, dirtVer: 0, side: 0, broken: this.jobs.has(def.id), fixed: false, seen: false, wig: 0, pop: 0, spot: null, tz: 0, shine: 0, polished: false, recipes: null, stepI: 0,
      };
      if (level.dirty.includes(def.id)) {
        // Both faces share one tool sequence, but each has its own dirt and foam.
        const profile = profileFor(def, r);
        const mk = () => makeGrime(def.shape, def.w, def.h, r, profile);
        // Detachable shells have an underside too. Keep dry-only jobs dry.
        const washBoth = !!profile.loose || profile.dust > 0 || this.twoFaced(def) || profile.grime > 0 || profile.prints > 0 || def.tool === 'sponge' || def.mat === 'glass';
        rt.dirt = washBoth ? [mk(), mk()] : [mk()];
        rt.recipes = rt.dirt.map((face) => recipeFor(def, face));
      }
      return rt;
    });
    this.resetDriver();
    this.g3 = new Bench3D(this);
    this.g3.syncDevice();
    sfx.place(level.device.parts[0].mat);
    if (host.tutorial && host.apartGuideInterval!==2 && level.device.hasBack) wait(0.5, () => toast(t('spinHint'), view.W / 2, view.H * 0.64, 14 * view.U, 2.4));
  }

  // ---------------- layout ----------------

  private deviceZoom = 1;
  private cleanZoom = 1;
  private deviceTarget = 1;
  private cleanTarget = 1;
  private focusReady = false;
  cleanAngle = 0;
  cleanPitch = 0;
  private cleanTargetAngle = 0;
  private cleanTargetPitch = 0;
  private faceStarts: Record<Layer, number>[] = [];
  // Weight the edge by length so vertex density cannot bias progress.
  rim: {x:number;y:number;nx:number;nz:number;weight:number;amount:number;scrub?:number}[]=[];
  private rimChanged=false;
  private spinRate=0;
  private toolSeconds=0;
  get autoTurning(){return this.toolSeconds>=3;}
  private prepareRim(p:RT,st:Step){
    this.rim=[];
    this.rimChanged=false;
    if(p.dirt?.length!==2 || !['foam','mist','rinse'].includes(st.act))return;
    const outline=outlineOf(p.def.shape);
    if(!outline)return;
    const loops=[outline.pts,...(outline.holes??[])];
    for(const [index,pts] of loops.entries()){
      let area=0;
      for(let i=0;i<pts.length;i++){
        const [x,z]=pts[i],[u,v]=pts[(i+1)%pts.length];
        area+=x*v-u*z;
      }
      const sign=(area<0?-1:1)*(index?-1:1);
      for(let i=0;i<pts.length;i++){
        const [x,z]=pts[i],[u,v]=pts[(i+1)%pts.length];
        const dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
        if(len<.001)continue;
        const n=Math.ceil(len/5);
        for(let j=0;j<n;j++){
          const t=(j+.5)/n;
          this.rim.push({x:x+t*dx,y:z+t*dz,nx:sign*dz/len,nz:-sign*dx/len,
            weight:len/n*(index ? .25 : 1),amount:0});
        }
      }
    }
  }

  private cleaningProgress(p:RT,st:Step){
    const faces=p.dirt!;
    const surface=faces.reduce((sum,f,i)=>sum+stepProgress(f,st,this.faceStarts[i]),0)/faces.length;
    if(!this.rim.length)return surface;
    let covered=0,total=0;
    for(const pt of this.rim){covered+=pt.weight*pt.amount;total+=pt.weight;}
    return .8*surface+.2*covered/total;
  }
  // Use the same rounded percentage as the HUD, including pre-treated faces.
  private toolProgress(p: RT, st: Step): number {
    const remaining = CLEAN_GOAL - this.toolBaseline;
    if (remaining <= 1e-6) return 1;
    const ratio = clamp((this.cleaningProgress(p,st) - this.toolBaseline) / remaining, 0, 1);
    return Math.round(ratio * 100) >= 97 ? 1 : ratio;
  }

  private get turningFace() { return this.drag.kind === 'rotateClean'; }
  get cleanSideDone() {
    const p = this.focus, st = this.step();
    return !!(p?.dirt && st && stepDone(p.dirt[p.side], st));
  }
  turnClean() {
    if (!this.focus?.dirt || this.drag.kind !== 'none') return;
    this.spinRate = 0;
    this.cleanTargetAngle = this.focus.dirt.length > 1
      ? (Math.round(this.cleanAngle / Math.PI) + (this.cleanAngle > 0 ? -1 : 1)) * Math.PI : 0;
    this.cleanTargetPitch = 0;
    sfx.flip();
  }
  private updateCleanPose(dt: number) {
    const p = this.focus;
    if (!p?.dirt) return;
    const dual = p.dirt.length === 2;
    const using = (dual || this.g3.ok) && this.drag.kind === 'tool' && this.chosen === this.step()?.tool &&
      this.toolPos.y < view.H * .74 && !this.toolPos.rest;
    this.toolSeconds=using?this.toolSeconds+dt:0;
    const working=this.autoTurning;
    const k = follow(this.turningFace ? 24 : 9, dt);
    // One revolution in about ten seconds. Pitch alternately exposes the two
    // ends, which stay hidden if we rotate only around the long axis.
    if (this.turningFace) this.spinRate = 0;
    else this.spinRate += ((working ? Math.PI / 7 : 0) - this.spinRate) * follow(6, dt);
    if (working && this.spinRate > .001) {
      this.cleanTargetAngle += this.spinRate * dt;
      this.cleanTargetPitch += (.31 + .58 * Math.sin(this.cleanTargetAngle + .8) - this.cleanTargetPitch) * follow(4, dt);
    }
    this.cleanAngle += (this.cleanTargetAngle - this.cleanAngle) * k;
    this.cleanPitch += (this.cleanTargetPitch - this.cleanPitch) * k;
    if (Math.abs(this.cleanTargetAngle - this.cleanAngle) < .001) this.cleanAngle = this.cleanTargetAngle;
    p.flipX = Math.cos(this.cleanAngle);
    p.side = dual && p.flipX < 0 ? 1 : 0;
  }

  get zoomTarget() { return this.focus ? this.cleanTarget : this.deviceTarget; }
  get zooming() { return this.deviceTarget !== this.deviceZoom; }
  get canZoom() {
    return !this.mini && !this.repairTransition && this.phase !== 'done'
      && !this.driver.busy && (!this.focus || !!this.focus.dirt);
  }
  setZoom(value: number) {
    if (!this.canZoom || this.drag.kind !== 'none' || !Number.isFinite(value)) return;
    const z = clamp(value, 0.8, 1.5);
    if (this.focus) this.cleanTarget = z;
    else this.deviceTarget = z;
    this.idle = 0;
  }
  private releaseTool() {
    this.chosen = null;
    this.toolSeconds = this.spraying = this.spinRate = 0;
    this.toolPos.rest = true;
    this.toolPos.scrub = 0;
  }
  interruptInput(){
    this.cancelForZoom();
    this.releaseTool();
    this.mini?.game.cancel?.();
  }
  cancelForZoom() {
    const dr = this.drag;
    cancelTag('blocked');
    this.lastTap.t = -1;
    this.stopSpin();
    if (dr.kind === 'part' && dr.rt) {
      cancelTag('grab');
      dr.rt.anim = false;
      dr.rt.lift = 0;
      dr.rt.seated = dr.from === 'device' ? 1 : 0;
    }
    if (dr.kind === 'driver') {
      this.driver.held = false;
      if (!this.driver.busy) this.driver.rest = true;
    }
    if (dr.kind === 'tool') this.releaseTool();
    // Keep the inspected angle when the finger lifts.
    this.drag = { kind: 'none', sx: 0, sy: 0, ox: 0, oy: 0, px: 0, py: 0, moved: false, from: 'device' };
  }
  get k() { return this.baseScale * this.deviceZoom; }
  get fittedScale() { return this.g3?.ok ? this.g3.devRoot.scale.x : this.k; }
  get baseScale(): number {
    const { W, H, U } = view;
    const d = this.L.device;
    return Math.min(W * .76 / d.w, H * .35 / d.h, U * 1.4);
  }
  get center(): { x: number; y: number } {
    const y=view.H*.325;
    // The canvas origin is below the wall. Center on the full playable viewport.
    return { x:view.W/2, y:this.phase==='done' ? y+((view.H-view.over)/2-y)*this.revealBlend : y };
  }
  // Reserve a place for every part before the first removal. Tray coordinates
  // are relative to the canvas below the HUD, not the entire phone screen.
  private trayLayout = new Map<RT, { x:number; y:number; w:number; h:number; rot:number; sc:number }>();
  private trayKey = '';
  private arrangeTray(rt:RT) {
    const {W,H,U}=view;
    const key=W+'/'+H;
    if (this.trayKey!==key) {
      this.trayKey=key;
      const left=W*.025, right=W*.875, top=H*.566, bottom=H*.817, gap=5*U;
      const parts=this.parts.filter(p=>p.def.kind!=='screw').map(p=>{
        p.spot=null;
        const bb=shapeBounds(p.def);
        const w=bb.x1-bb.x0, h=bb.y1-bb.y0;
        const depth=this.g3.ok ? this.g3.stack(p).thick : p.def.thick??0;
        return {p,rot:h>w?Math.PI/2:0,major:Math.max(w,h),minor:Math.min(w,h)+depth*.47};
      }).sort((a,b)=>b.minor-a.minor || b.major-a.major);
      // Try full scale first. Reduce the largest silhouettes before small
      // touch targets. A fixed packing order keeps the remaining slots stable.
      for(let attempt=0;attempt<60;attempt++){
        this.trayLayout.clear();
        const limit=this.baseScale*Math.pow(.945,attempt);
        for(const {p,rot,major,minor} of parts){
          const sc=Math.min(this.baseScale,Math.max(limit,32*U/Math.max(major,minor,1)));
          const w=Math.max(29*U,major*sc),h=Math.max(28*U,minor*sc);
          const taken=[...this.trayLayout.values()];
          const xs=[left,...taken.map(s=>s.x+s.w/2+gap)].sort((a,b)=>a-b);
          const ys=[top,...taken.map(s=>s.y+s.h/2+gap)].sort((a,b)=>a-b);
          find:for(const y of ys)for(const x of xs){
            if (x+w>right || y+h>bottom) continue;
            if(taken.some(s=>Math.abs(s.x-x-w/2)<(s.w+w)/2+gap-.01 &&
              Math.abs(s.y-y-h/2)<(s.h+h)/2+gap-.01))continue;
            this.trayLayout.set(p,{x:x+w/2,y:y+h/2,w,h,rot,sc});
            break find;
          }
          if(!this.trayLayout.has(p))break;
        }
        if(this.trayLayout.size===parts.length)break;
      }
    }
    return this.trayLayout.get(rt)??{x:W*.45,y:H*.68,w:28*U,h:28*U,rot:0,sc:this.baseScale};
  }

  traySc(rt:RT) {return this.arrangeTray(rt).sc;}
  trayPos(rt:RT) {
    const slot=this.arrangeTray(rt);
    return rt.spot ? {...slot,...rt.spot} : slot;
  }
  // Snap only as far as needed to avoid occupied or reserved slots and HUD.
  clampSpot(p:RT) {
    const {W,H,U}=view, s=this.trayPos(p);
    const other=[...this.trayLayout.keys()].filter(q=>q!==p).map(q=>this.trayPos(q));
    const gap=4*U;
    const xs=[p.x],ys=[p.y];
    for(const q of other)for(const sign of [-1,1]){
      xs.push(q.x+sign*((q.w+s.w)/2+gap));
      ys.push(q.y+sign*((q.h+s.h)/2+gap));
    }
    let best=Infinity, result={x:s.x,y:s.y};
    for(const cx of xs)for(const cy of ys){
      const x=clamp(cx,W*.025+s.w/2,W*.875-s.w/2);
      const y=clamp(cy,H*.566+s.h/2,H*.817-s.h/2);
      const distance=(x-p.x)**2+(y-p.y)**2;
      if(distance>=best || other.some(q=>Math.abs(q.x-x)<(q.w+s.w)/2+gap-.01 &&
        Math.abs(q.y-y)<(q.h+s.h)/2+gap-.01)) continue;
      best=distance;result={x,y};
    }
    return result;
  }
  dishPos() { const { H, U } = view; return { x: view.W*.16, y: H*.075, r: 38 * U }; }
  driverRest() { const { W, H, U } = view; return { x: W*.53, y: H*.915, ang: .08 }; }
  /** Where the cleaning tool waits: beside the part, clear of the dirt chips and the tool buttons. */
  toolRest() { const { W, H, U } = view; return { x: W - 58 * U, y: H * 0.69 }; }
  focusPos() { const { W, H } = view; return { x: W / 2, y: H * .35 }; }
  focusSc(rt: RT) { return this.focusBase(rt) * this.cleanZoom; }
  focusBase(rt: RT): number {
    const { W, H, U } = view;
    if (this.g3?.ok && this.focus === rt) {
      const depth = this.g3.stack(rt).thick;
      return Math.min(W * .65 / Math.max(rt.def.w, depth), H * .42 / Math.max(rt.def.h, depth * .82), U * 3);
    }
    return Math.min((W * 0.72) / rt.def.w, (H * 0.34) / rt.def.h, U * 2.4);
  }

  /** How the visible face is turned on the mat (0 without WebGL). */
  get heading(): number { return this.g3?.ok ? this.g3.heading() : 0; }

  home(rt: RT): { x: number; y: number } {
    if (this.g3?.ok) return this.g3.homeScreen(rt);
    const c = this.center;
    const lift = this.screw === rt ? this.screwFeed * 0.65 : 0;
    return { x: c.x + rt.def.x * this.k * this.flipK, y: c.y + (rt.def.y - lift) * this.k };
  }

  resetDriver(): void {
    const r = this.driverRest();
    Object.assign(this.driver, { x: r.x, y: r.y, ang: r.ang, stand: 0, twist: 0, prog: 0, busy: false, held: false, rest: true });
  }

  // ---------------- rules ----------------

  byId(id: string): RT { return this.parts.find((p) => p.def.id === id)!; }

  visibleOnSide(rt: RT): boolean {
    return rt.def.side === 'A' || rt.def.side === this.viewSide;
  }
  /** Parts that must be out before rt comes out. */
  blockers(rt: RT): RT[] {
    return (rt.def.needs ?? []).map((id) => this.byId(id)).filter((p) => p.state === 'in');
  }
  canRemove(rt: RT): boolean {
    return rt.state === 'in' && this.blockers(rt).length === 0;
  }
  /** Parts that must be back in before rt goes in. */
  fitBlockers(rt: RT): RT[] {
    return this.parts.filter((q) => q.state === 'out' && (q.def.needs ?? []).includes(rt.def.id));
  }
  canFit(rt: RT): boolean {
    return rt.state === 'out' && this.fitBlockers(rt).length === 0;
  }
  countIn(): number { return this.parts.filter((p) => p.state === 'in').length; }

  // ---------------- update ----------------

  g3!: Bench3D;

  lastPhase: Phase = 'apart';

  update(dt: number, elapsed=dt): void {
    const easeZoom = (z: number, target: number) =>
      Math.abs(z - target) < .001 ? target : z + (target - z) * follow(18, dt);
    if(this.phase==='done'){
      this.updateReveal(elapsed);
      if(this.completed)return;
    }else this.deviceZoom = easeZoom(this.deviceZoom, this.deviceTarget);
    if (this.focus && this.focusReady) {
      this.cleanZoom = easeZoom(this.cleanZoom, this.cleanTarget);
      this.focus.sc = this.focusSc(this.focus);
      Object.assign(this.focus, this.focusPos());
    }
    if (this.phase !== this.lastPhase) {
      this.lastPhase = this.phase;
      this.stalled=this.rotateCue=0;
      if(this.phase==='rebuild')this.resetAssemblyGuide();
      // the parts that need work come to the top of the pile, never buried
      for (const p of this.parts) {
        if (p.state !== 'out') continue;
        if (this.phase === 'repair' && ((p.broken && !p.fixed) || p.dirt)) { p.tz = ++this.topZ; p.wig = 1; }
      }
    }
    for (const p of this.parts) if (p.state === 'in' && !p.seen && this.visibleOnSide(p) && this.blockers(p).length === 0) p.seen = true;
    this.time += dt;
    this.idle += dt;
    this.hintT = Math.max(0, this.hintT - dt);
    if (this.phase === 'apart' && !this.focus && !this.mini && !this.driver.busy) this.apartWait += elapsed;
    if(!this.mini && !this.repairTransition && (this.focus ? this.focusReady : this.phase==='repair'))this.stalled+=elapsed;
    if(!this.driver.busy)this.rotateCue=Math.max(0,this.rotateCue-elapsed);
    this.updateAssemblyGuide(elapsed);
    const dg = this.drag;
    if (dg.kind === 'part' && dg.rt && dg.tx !== undefined && dg.ty !== undefined) {
      const k = 1 - Math.exp(-dt * 48);
      dg.rt.x += (dg.tx - dg.rt.x) * k;
      dg.rt.y += (dg.ty - dg.rt.y) * k;
    }

    this.shake = Math.max(0, this.shake - dt * 4);
    for (const p of this.parts) {
      p.wig = Math.max(0, p.wig - dt * 3);
      p.pop = Math.max(0, p.pop - dt * 3);
    }
    if (this.mini) this.mini.update(dt,elapsed);
    this.updateSpin(dt);
    if (this.g3.ok) this.g3.syncDevice();
    if (this.phase === 'done') {
      // (with WebGL the celebration is 3D and rides on the gadget: three/donefx.ts)
      const fxd = this.L.device.workFx;
      if (fxd && fxd.kind !== 'flash' && !this.g3.ok && Math.random() < dt * 5) {
        const c = this.center;
        emit(fxd.kind, c.x + fxd.x * this.k, c.y + fxd.y * this.k, 1, {
          color: fxd.color, speed: 84 * view.U, dir: fxd.dir, spread: 0.5, life: 1.2, size: 6 * view.U,
        });
      }
    }
    const settle = follow(14, dt);
    if (this.focus && this.toolPos.rest) {
      const r = this.toolRest();
      this.toolPos.x += (r.x - this.toolPos.x) * settle;
      this.toolPos.y += (r.y - this.toolPos.y) * settle;
    }
    this.toolPos.scrub = Math.max(0, this.toolPos.scrub - dt * 2);
    this.glideTool(follow(40, dt));
    if (this.focus) {
      let d = this.aimTarget() - this.toolAim;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      // Keep the angle continuous across ±π so the cloth can't jump a quarter turn.
      this.toolAim += d * follow(9, dt);
    }
    const fp = this.focus;
    this.updateCleanPose(dt);
    const turned = !!fp && !this.turningFace;
    const st = this.step();
    // a spray works for as long as the finger holds it on the part
    this.spraying = st?.mode === 'spray' && this.chosen===st.tool && this.drag.kind === 'tool' && turned && this.toolPos.y < view.H*.74 ? 1 : 0;
    if (this.spraying) this.sprayTick(dt);
    // re-read the dirt a few times a second while cleaning, and once the finger lifts
    if (fp?.dirt && turned && st) {
      this.measureT -= dt;
      if (this.measureT <= 0 || this.drag.kind !== 'tool') {
        const changed = fp.dirt.some(face => face.stale);
        if (changed || this.rimChanged) {
          this.rimChanged = false;
          for (const face of fp.dirt) if (face.stale) measure(face);
          this.measureT = .12;
          const coverage=this.toolProgress(fp,st);
          if(coverage>this.bestCoverage){this.stalled=0;this.bestCoverage=coverage;}
          if (coverage === 1) this.nextStep(fp);
        }
      }
    }
    for (const p of this.parts) {
      if (p.shine > 0) { p.shine += dt * 1.1; if (p.shine >= 1) p.shine = 0; p.dirtVer++; }
      // spotless parts glint now and then where they lie
      if (p.polished && p.state === 'out' && !p.anim && p !== this.focus && Math.random() < dt * 0.35) {
        const s = this.trayPos(p), sc = this.traySc(p);
        emit('spark', s.x + (Math.random() - 0.5) * p.def.w * sc * 0.7, s.y + (Math.random() - 0.5) * p.def.h * sc * 0.6, 1, { color: ['#ffffff', '#fff6c8'], speed: 6, size: 7 * view.U, life: 0.7 });
      }
    }
    if (this.driver.rest && !this.driver.busy) {
      const r = this.driverRest();
      this.driver.x += (r.x - this.driver.x) * settle;
      this.driver.y += (r.y - this.driver.y) * settle;
      this.driver.ang += (r.ang - this.driver.ang) * settle;
    }
  }

  private updateSpin(dt: number): void {
    if (dt <= 0) return;
    if (this.drag.kind === 'spin' || this.spinDx || this.spinDy) {
      const k = follow(18, dt);
      this.spinVx += (this.spinDx / dt - this.spinVx) * k;
      this.spinVy += (this.spinDy / dt - this.spinVy) * k;
      this.spinDx = this.spinDy = 0;
      return;
    }
    const speed = Math.hypot(this.spinVx, this.spinVy);
    if (speed < 2) { this.spinVx = this.spinVy = 0; return; }
    // Integrate the decay over this frame. Bound even a very fast flick to
    // less than a quarter-turn after release so the screws stay reachable.
    const drag = 5.6, k = follow(drag, dt), limit = Math.min(1, 720 / speed);
    this.spinVx *= limit; this.spinVy *= limit;
    this.g3.turn(this.spinVx * k / drag, this.spinVy * k / drag);
    this.spinVx *= 1 - k; this.spinVy *= 1 - k;
  }

  stopSpin(): void {
    this.spinDx = this.spinDy = this.spinVx = this.spinVy = 0;
  }

  // ---------------- phase flow ----------------

  phaseLabel(): { line: string; prog: number; done: boolean } {
    const total = this.parts.length;
    switch (this.phase) {
      case 'apart': { const out = total - this.countIn(); return { line: `${t('takeApart')} (${out}/${total})`, prog: out / total, done: false }; }
      case 'repair': {
        const jobs = this.jobCount();
        return { line: `${t('repairClean')} (${jobs.done}/${jobs.total})`, prog: jobs.done / Math.max(1, jobs.total), done: false };
      }
      case 'clean': {
        const d = this.parts.filter((p) => this.L.dirty.includes(p.def.id));
        const ok = d.filter((p) => !p.dirt).length;
        return { line: `${t('clean')} (${ok}/${d.length})`, prog: ok / Math.max(1, d.length), done: false };
      }
      case 'rebuild': { const n = this.countIn(); return { line: `${t('rebuild')} (${n}/${total})`, prog: n / total, done: false }; }
      default: return { line: t('done'), prog: 1, done: true };
    }
  }

  progress(): number {
    const total = this.parts.length;
    switch (this.phase) {
      case 'apart': return 0.4 * (1 - this.countIn() / total);
      case 'repair': { const j=this.jobCount(); return .4+.2*j.done/Math.max(1,j.total); }
      case 'clean': return 0.55;
      case 'rebuild': return 0.6 + 0.4 * (this.countIn() / total);
      default: return 1;
    }
  }

  /** Repairs and cleanings, done or not: they can be taken in any order. */
  jobCount(): { done: number; total: number } {
    let done = 0, total = 0;
    for (const p of this.parts) {
      if (p.broken) { total++; if (p.fixed) done++; }
      if (this.L.dirty.includes(p.def.id)) { total++; if (!p.dirt) done++; }
    }
    return { done, total };
  }

  hasWork(): boolean { return this.parts.some((p) => (p.broken && !p.fixed) || p.dirt); }

  /** A repair or a cleaning just finished: move on once nothing is left (taking apart moves on by itself). */
  afterJob(): void {
    this.stalled=0;
    if (this.phase === 'repair' && !this.hasWork() && !this.focus && !this.mini) this.advance();
  }

  advance(): void {
    this.idle = 0;
    if (this.phase === 'apart') {
      this.phase = this.hasWork() ? 'repair' : 'rebuild';
      if (this.phase === 'repair') this.host.onDisassembled();
      sfx.success();
      return;
    }
    if (this.phase === 'repair') {
      if (this.hasWork()) return; // more jobs on the mat
      this.phase = 'rebuild';
      sfx.success();
      return;
    }
    if (this.phase === 'clean') {
      this.phase = 'rebuild';
      sfx.success();
      return;
    }
    if (this.phase === 'rebuild') {
      this.phase = 'done';
      this.interruptInput();
      this.revealZoom=this.deviceZoom;
      this.deviceTarget=1.14;
      cancelTag('pose');
      if (this.g3.ok) this.g3.resetPose(.65);
      else this.viewSide = 'F';
      sfx.fanfare();
      haptic(60);
      wait(0.4, () => sfx.device(this.L.device.id));
      const c = this.center;
      if (!this.g3.ok) {
        emit('ring', c.x, c.y, 1, { color: '#fff3c0', size: 60 * view.U, life: 0.8, speed: 0 });
        emit('spark', c.x, c.y, 36, { color: ['#fff', '#ffe28a', '#c8f7ff'], speed: 320, size: 9, life: 1.2 });
        emit('star', c.x, c.y, 14, { color: ['#ffd23f', '#fff'], speed: 260, size: 7, life: 1.1 });
      }
    }
  }

  advanceFromClean(): void {
    if (this.parts.every((p) => !p.dirt)) {
      this.phase = 'rebuild';
      sfx.success();
    }
  }

  // ---------------- drawing ----------------

  draw(c: C, oy = 0): void {
    if (!this.g3.ok) { this.draw2D(c, oy); return; }
    const { W, H, U } = view;
    c.save();
    c.translate(0, oy);
    if (this.shake > 0) c.translate(Math.sin(this.time * 80) * this.shake * 3, 0);
    // 3D: the desk, mat and everything resting on it
    this.g3.renderBack(c);

    // 2D overlays on top of the models
    if (this.phase === 'rebuild' && this.dishScrews > 0 && this.parts.some((p) => p.def.kind === 'screw' && this.showAssemblyGuide(p) && this.canFit(p))) {
      const dp = this.dishPos();
      c.strokeStyle = `rgba(255,236,150,${0.4 + Math.sin(this.time * 5) * 0.3})`;
      c.lineWidth = 3;
      c.beginPath(); c.arc(dp.x, dp.y, dp.r + 5, 0, Math.PI * 2); c.stroke();
    }
    this.deviceOverlays(c);
    for (const p of this.parts) if (p.state === 'out' && !p.anim && p.def.kind !== 'screw' && p !== this.focus) this.trayOverlays(c, p);
    this.drawGhost(c);

    if (this.focus) {
      const p = this.focus;
      c.fillStyle = 'rgba(11,29,40,0.44)';
      c.fillRect(-10, 0, W + 20, H + 10); // the shop wall above the desk stays as it is
      // Soft contact shadow on the work mat, clear of the tool shelf.
      c.save();
      c.translate(p.x, p.y + p.def.h * p.sc * .42 + 9 * U);
      c.scale(p.def.w * p.sc * .66 + 12 * U, 15 * U);
      const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      shadow.addColorStop(0, 'rgba(4,17,24,.43)');
      shadow.addColorStop(1, 'rgba(4,17,24,0)');
      c.fillStyle = shadow;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    // 3D: what is in the hand / in focus
    this.g3.renderFront(c);

    const d = this.driver;
    if (d.prog > 0 && !this.focus) {
      c.strokeStyle = 'rgba(255,255,255,0.95)';
      c.lineWidth = 3.5 * U;
      c.lineCap = 'round';
      c.beginPath(); c.arc(d.x, d.y, 24 * U, -Math.PI / 2, -Math.PI / 2 + d.prog * Math.PI * 2); c.stroke();
    }
    if (this.focus) {this.focusUI(c);this.g3.drawLifted(c);}
    this.drawUI(c);
    c.restore();
    if (this.mini) this.mini.draw(c);
  }

  drawUI(c: C): void {
    const { W, H, U } = view;
    if (this.drag.kind === 'part' && this.drag.rt) pill(c, W / 2, H - 34 * U, tr(this.drag.rt.def.name), 15 * U, 1);
    this.drawHints(c);
  }

  drawGhost(c: C): void {
    const dr = this.drag;
    if (this.phase !== 'rebuild' || dr.kind !== 'part' || !dr.rt || dr.from !== 'tray' || !this.showAssemblyGuide(dr.rt) || !this.canFit(dr.rt)) return;
    const h = this.home(dr.rt);
    c.save();
    c.translate(h.x, h.y);
    c.rotate(-this.heading);
    c.scale(this.fittedScale * this.flipK, this.fittedScale);
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);
    c.fillStyle = `rgba(255,246,200,${0.18 + pulse * 0.12})`;
    c.fill(dr.rt.def.shape);
    c.setLineDash([6, 5]);
    c.lineDashOffset = -this.time * 20;
    c.strokeStyle = `rgba(255,255,255,${0.6 + pulse * 0.4})`;
    c.lineWidth = 2.5 / this.k;
    c.stroke(dr.rt.def.shape);
    c.restore();
  }

  /** Screw-hole glows in screen space over the 3D gadget (the switched-on show is 3D: three/donefx.ts). */
  deviceOverlays(c: C): void {
    const k = this.k;
    if (this.phase === 'rebuild') {
      // empty screw holes, wherever they are on the turned gadget
      for (const p of this.parts) {
        if (p.def.kind !== 'screw' || p.state !== 'out' || p.anim || !this.visibleOnSide(p) || !this.showAssemblyGuide(p) || !this.canFit(p)) continue;
        const glow = 0.5 + 0.5 * Math.sin(this.time * 5);
        const h = this.home(p);
        c.save();
        c.translate(h.x, h.y);
        c.scale(k, k);
        c.fillStyle = `rgba(255,236,150,${0.25 + glow * 0.3})`;
        c.beginPath(); c.arc(0, 0, SCREW_R * 1.9, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(0,0,0,0.55)';
        c.beginPath(); c.arc(0, 0, SCREW_R * 0.75, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
  }

  trayOverlays(c: C, p: RT): void {
    const s = this.trayPos(p);
    const sc = this.traySc(p);
    const bx = s.x + Math.min(p.def.w * sc * 0.5, s.w * 0.4), by = s.y - Math.min(p.def.h * sc * 0.5, s.h * 0.42) - 8 * view.U;
    if (!p.dirt && p.broken && !p.fixed) badge(c, bx, by, view.U, 'broken', this.time, this.jobGlyph(p));
    else if (p.dirt) badge(c, bx, by, view.U * 0.85, 'dirty', this.time);
    if (this.phase === 'rebuild' && this.showAssemblyGuide(p) && this.canFit(p) && this.drag.rt !== p) {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.18 + 0.14 * Math.sin(this.time * 4);
      c.fillStyle = '#fff6c8';
      c.beginPath(); c.ellipse(s.x, s.y, s.w * 0.44, s.h * 0.44, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }

  private showStepDoneUntil = 0;
  private toolBaseline = 0;
  private drawToolProgress(c: C, value: number) {
    const { W,H,U } = view;
    const w=W*.855, h=Math.min(H*.033,19*U), x=W/2, y=H*.709;
    c.save();
    c.beginPath();rrc(c,x,y,w,h,h/2);
    c.fillStyle='#512c1a'; c.fill();
    c.lineWidth=1.8*U;c.strokeStyle='#ffda8e';c.stroke();
    c.save();
    c.clip();
    const fill=c.createLinearGradient(0,y-h/2,0,y+h/2);
    fill.addColorStop(0,'#e6ff8c');fill.addColorStop(.37,'#a6df31');fill.addColorStop(1,'#5d9c12');
    c.fillStyle=fill;c.fillRect(x-w/2,y-h/2,w*value,h);
    c.restore();
    const percent = value >= 1 ? 100 : Math.min(99,Math.round(value*100));
    text(c,percent+'%',x,y+.6*U,h*.86,'#fffef6',{font:'bold',stroke:'#492608',strokeW:2.2*U});
    c.restore();
  }

  focusUI(c: C): void {
    const p = this.focus!;
    if (!p.recipes || (!p.dirt && !this.host.tutorial)) {
      if (this.time < this.showStepDoneUntil) this.drawToolProgress(c,1);
      return;
    }
    const { W, H, U } = view;
    const steps = p.recipes[Math.min(p.side, p.recipes.length - 1)];
    const st = steps[Math.min(p.stepI, steps.length - 1)];
    if (!st) return;
    if (this.chosen && !this.toolPos.rest) {
      const tp=this.toolPos;
      if (this.chosen==='brush'||this.chosen==='cloth'||this.chosen==='sponge') {
        if (!this.g3.ok) this.drawRubTool(c,this.chosen);
      } else if(!this.g3.ok){
        const reach=30*U;
        drawSprayTool(c,this.chosen,tp.x+Math.cos(this.toolAim)*reach,tp.y+Math.sin(this.toolAim)*reach,U*1.35,this.spraying,this.time,this.toolAim,reach,this.g3.ok);
      }
    }
    const y=H*.845;
    const complete = !p.dirt || (this.time < this.showStepDoneUntil && !this.chosen);
    this.drawToolProgress(c, complete ? 1 : this.toolProgress(p,st));
    c.save();
    const wood=c.createLinearGradient(0,H*.74,0,H);
    wood.addColorStop(0,'#fff1c5');wood.addColorStop(.18,'#e4a766');wood.addColorStop(1,'#ffdda6');
    c.fillStyle=wood;c.fillRect(0,H*.74,W,H*.26);
    c.fillStyle='#b77c4d';c.fillRect(0,H*.744,W,H*.19);
    c.fillStyle='#f3d9ab';c.fillRect(0,H*.751,W,H*.176);
    c.setLineDash([5*U,4*U]);c.strokeStyle='#c48b51';c.lineWidth=1.4*U;
    c.strokeRect(4*U,H*.764,W-8*U,H*.15);c.setLineDash([]);
    const guided = this.host.tutorial;
    const width = this.slotWidth();
    const slots = guided ? this.rack : this.rack.slice(this.rackPage*3,this.rackPage*3+3);
    slots.forEach((tool,i)=>{
      const x=this.slotX(i);
      const done = guided && i < p.stepI;
      const current = guided ? i === p.stepI : tool === st.tool;
      if(tool===this.chosen && (!guided || current)){
        c.fillStyle=this.time<this.rejectedUntil?'#ef877e55':'#a0592418';
        c.beginPath();rrc(c,x,y,width*.8,H*.123,14*U);c.fill();
        return;
      }
      c.save();
      if (guided || (current && this.hintT > 0)) {
        c.fillStyle = done ? '#d8eba5' : current ? '#fff7d6' : '#f8e7c6';
        c.strokeStyle = done ? '#78a447' : current ? '#ef9521' : '#deba83';
        c.lineWidth = (current ? 3 : 1.5)*U;
        c.beginPath();rrc(c,x,y,width*.9,H*.132,Math.min(12*U,width*.2));c.fill();c.stroke();
      }
      if (done) c.globalAlpha *= .55;
      const size = Math.min(1,width/(W*.25));
      const thumbnail=this.g3.ok?this.g3.toolImage(tool):undefined;
      if(thumbnail){
        const d=Math.min(W*.304*size,H*.205);
        c.save();c.shadowColor='#70311970';c.shadowBlur=3*U;c.shadowOffsetY=4*U;
        c.drawImage(thumbnail,x-d/2,y-d/2,d,d);c.restore();
      } else {
        c.translate(x,y);
        c.scale(size,size);
        this.drawRackIcon(c,tool);
      }
      c.restore();
      if(!done && (tool==='mister'||tool==='foamer'||tool==='hose')){
        const foam=tool==='foamer', r=Math.min(13*U,width*.2);
        c.save();c.translate(x+width*.26,y+H*.037);c.scale(r,r);
        c.lineWidth=.13;c.strokeStyle='#fff8dd';
        c.fillStyle=foam?'#df397b':tool==='hose'?'#1468ad':'#029bd5';
        c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill();c.stroke();
        c.fillStyle=c.strokeStyle='#fff';
        if(foam){
          for(const [a,b,radius] of [[-.29,.2,.32],[.35,.23,.2],[.12,-.35,.25]]){
            c.beginPath();c.arc(a,b,radius,0,Math.PI*2);c.stroke();
          }
        }else if(tool==='mister'){
          c.beginPath();c.moveTo(0,-.74);c.bezierCurveTo(-1,.42,-.33,.64,0,.64);
          c.bezierCurveTo(.33,.64,1,.42,0,-.74);c.fill();
        }else{
          c.lineCap='round';
          for(const i of [-1,0,1]){c.beginPath();c.moveTo(i*.28,-.24);c.lineTo(i*.52,.55);c.stroke();}
          c.beginPath();c.moveTo(-.42,-.51);c.lineTo(.42,-.51);c.stroke();
        }
        c.restore();
      }
      if(done){
        const r=Math.min(11*U,width*.19);
        c.save();
        c.translate(x+width*.32,y-H*.047);
        c.fillStyle='#62b62e';c.strokeStyle='#39791e';c.lineWidth=1.6*U;
        c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.stroke();
        c.strokeStyle='#fff';c.lineWidth=r*.29;c.lineCap=c.lineJoin='round';
        c.beginPath();c.moveTo(-r*.5,0);c.lineTo(-r*.13,r*.36);c.lineTo(r*.51,-r*.36);c.stroke();
        c.restore();
      }
    });
    if(guided){c.restore();return;}
    for(const side of [-1,1]){
      const x=W*(.5+side*.418);
      c.fillStyle='#ffbd4b';c.strokeStyle='#9e5930';c.lineWidth=2*U;
      c.beginPath();c.arc(x,y,20*U,0,Math.PI*2);c.fill();c.stroke();
      c.fillStyle='#fffbea';c.beginPath();c.moveTo(x+12*side*U,y);
      c.lineTo(x-6*side*U,y-11*U);c.lineTo(x-6*side*U,y+11*U);c.closePath();c.fill();
      c.fillRect(x-11*side*U,y-4*U,side*11*U,8*U);
    }
    for(let i=0;i<2;i++){
      c.fillStyle=i===this.rackPage?'#e5942a':'#fff7db';
      c.beginPath();c.arc(W/2+(i-.5)*16*U,H*.966,5*U,0,Math.PI*2);c.fill();c.stroke();
    }
    c.restore();
  }

  private drawRackIcon(c:C,tool:ToolArt){
    const {W,H,U}=view;
    const x=0,y=0;
    const img=skin('tool_'+tool);
    if(img){
        const sc=Math.min(W*.196/img.naturalWidth,H*.126/img.naturalHeight);
        const iw=img.naturalWidth*sc,ih=img.naturalHeight*sc;
        c.save();c.translate(x,y);c.shadowColor='#61301570';c.shadowBlur=3*U;c.shadowOffsetY=4*U;
        c.drawImage(img,-iw/2,-ih/2,iw,ih);c.restore();
      }else if(tool==='brush')drawBrush(c,x,y,U*.65,.25,0);
      else if(tool==='sponge')drawSponge(c,x,y,U*.8,0,0);
      else if(tool==='cloth')drawCloth(c,x,y,U*.8,0,0);
      else drawSprayTool(c,tool,x-23*U,y-6*U,.55*U,0,this.time,0);
  }

  private slotWidth(){
    return view.W * (this.host.tutorial ? Math.min(.29,.94/this.rack.length) : .25);
  }
  private slotX(i:number){
    const count=this.host.tutorial ? this.rack.length : 3;
    return view.W/2 + (i-(count-1)/2)*this.slotWidth();
  }

  private shuffleRack(p:RT){
    if(this.host.tutorial){
      // One slot per action, even when the same tool is used twice.
      this.rack=p.recipes![p.side].map(step=>step.tool);
      this.rackPage=0;
      return;
    }
    const tools=Array.from(new Set(p.recipes![p.side].map(step=>step.tool)));
    const pool:ToolArt[]=['brush','cloth','sponge','mister','dryer','hose','foamer','blower'];
    while(tools.length<6){
      const pick=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
      if(!tools.includes(pick))tools.push(pick);
    }
    for(let i=tools.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [tools[i],tools[j]]=[tools[j],tools[i]];
    }
    this.rack=tools;this.rackPage=0;
  }

  private checkTool(x:number,y:number){
    if(this.chosen===this.step()?.tool)return true;
    if(!this.wrongOnce&&this.focusHit(x,y)){
      this.mistakes++;this.wrongOnce=true;this.rejectedUntil=this.time+.45;
      const corner=this.focus && this.g3.ok ? this.g3.cleanCorner(this.focus) : {x,y};
      stepError(corner.x,corner.y);
      sfx.error();haptic(18);
    }
    return false;
  }

  dispose(): void {
    this.g3.dispose();
  }

  /** The original flat renderer, used when WebGL is unavailable. */
  draw2D(c: C, oy = 0): void {
    const { W, H, U } = view;
    c.save();
    c.translate(0, oy);
    if (this.shake > 0) c.translate(Math.sin(this.time * 80) * this.shake * 3, 0);
    drawMat(c);
    drawDish(c, this.dishPos().x, this.dishPos().y, this.dishPos().r, this.dishScrews,
      this.phase === 'rebuild' && this.dishScrews > 0 && this.parts.some((p) => p.def.kind === 'screw' && this.showAssemblyGuide(p) && this.canFit(p)) ? 0.4 + Math.sin(this.time * 5) * 0.3 : 0);

    // tray parts (behind)
    for (const p of this.parts) if (p.state === 'out' && !p.anim && p.def.kind !== 'screw' && p !== this.focus) this.drawPartTray(c, p);

    // the gadget
    this.drawDevice(c);

    this.drawGhost(c);

    // animating / dragged parts (on top)
    for (const p of this.parts) if (p.anim && p !== this.focus) this.drawPartFree(c, p);
    for (const f of this.flying) {
      c.save();
      c.translate(f.x, f.y); c.rotate(f.turn);
      c.scale(f.sc * this.k, f.sc * this.k * Math.max(0.25, Math.abs(Math.cos(f.tilt))));
      this.parts.find((p) => p.def.kind === 'screw')?.def.draw(c, this.ds(null));
      c.restore();
    }

    // clean focus
    if (this.focus) this.drawFocus(c);

    // tools
    if (this.phase === 'apart' || this.phase === 'rebuild' || this.phase === 'repair' || this.phase === 'clean') {
      if (!this.focus) {
        const d = this.driver;
        drawScrewdriver(c, d.x, d.y, d.ang, U * 1.05, d.stand, -d.twist, d.prog);
      }
    }

    // name of the part in hand, bottom centre (like the reference)
    if (this.drag.kind === 'part' && this.drag.rt) pill(c, W / 2, H - 34 * U, tr(this.drag.rt.def.name), 15 * U, 1);

    this.drawHints(c);
    c.restore();
    if (this.mini) this.mini.draw(c);
  }

  /** Local device clock. The first flash and toast ejection match the
   * 400 ms power-on cue, regardless of time spent at the bench. */
  get workTime(): number {
    const id = this.L.device.id;
    return this.powerTime + (id === 'camera' ? 1.25 - 0.4 : id === 'toaster' ? 0.6 / 0.35 - 0.4 : 0);
  }

  ds(rt: RT | null, inDevice = false): DrawState {
    return {
      view: inDevice ? this.viewSide : 'F',
      inDevice,
      time: this.power > 0 ? this.workTime : this.time,
      broken: !!rt && rt.broken && !rt.fixed,
      power: this.power,
    };
  }

  drawDevice(c: C): void {
    const cc = this.center;
    const k = this.k;
    const vis = this.parts
      .filter((p) => p.state === 'in' && !p.anim && this.visibleOnSide(p))
      .sort((a, b) => a.def.z - b.def.z);
    c.save();
    c.translate(cc.x, cc.y);
    if(this.phase==='done')c.rotate(this.revealTurn*.35);
    c.scale(this.flipK, 1);
    for (const p of vis) {
      if (this.blockers(p).length === 0) p.seen = true;
      c.save();
      c.translate(p.def.x * k, p.def.y * k);
      const wig = Math.sin(this.time * 50) * p.wig * 0.06;
      if (this.screw === p) {
        c.translate(0, -this.screwFeed * k * 0.65);
        c.rotate(-this.driver.twist);
      }
      c.rotate(wig);
      const s = k * (1 + p.pop * 0.014);
      c.scale(s, s);
      p.def.draw(c, this.ds(p, true));
      this.overlays(c, p);
      c.restore();
    }
    // empty screw holes during rebuild
    if (this.phase === 'rebuild') {
      for (const p of this.parts) {
        if (p.def.kind !== 'screw' || p.state !== 'out' || p.anim || !this.visibleOnSide(p) || !this.showAssemblyGuide(p) || !this.canFit(p)) continue;
        const glow = 0.5 + 0.5 * Math.sin(this.time * 5);
        c.save();
        c.translate(p.def.x * k, p.def.y * k);
        c.scale(k, k);
        c.fillStyle = `rgba(255,236,150,${0.25 + glow * 0.3})`;
        c.beginPath(); c.arc(0, 0, SCREW_R * 1.9, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(0,0,0,0.5)';
        c.beginPath(); c.arc(0, 0, SCREW_R * 0.75, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
    if (this.power > 0) {
      c.save();
      c.scale(k, k);
      this.L.device.working(c, this.workTime, this.power);
      c.restore();
    }
    c.restore();
    // halo when done
    if (this.phase === 'done') {
      const r = Math.max(this.L.device.w, this.L.device.h) * k * 0.7;
      c.save();
      c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(cc.x, cc.y, r * 0.2, cc.x, cc.y, r * 1.1);
      g.addColorStop(0, `rgba(255,240,200,${0.18 * this.power})`);
      g.addColorStop(1, 'rgba(255,240,200,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(cc.x, cc.y, r * 1.1, 0, Math.PI * 2); c.fill();
      c.restore();
      for (let i = 0; i < 8; i++) {
        const a = this.time * 0.6 + (i / 8) * Math.PI * 2;
        const rr2 = r * (0.85 + 0.1 * Math.sin(this.time * 2 + i));
        sparkleShape(c, cc.x + Math.cos(a) * rr2, cc.y + Math.sin(a) * rr2 * 0.8, (5 + 3 * Math.sin(this.time * 4 + i)) * view.U, 'rgba(255,255,255,0.9)');
      }
    }
  }

  /** A part you can turn over and find a second real face on: the base of a two-faced gadget. */
  twoFaced(def: PartDef): boolean {
    return !!this.L.device.hasBack && def.z === 0;
  }

  /** Dirt, scorch marks and badges drawn in part-local space (already scaled).
   *  `face` 1 paints the back face's canvas, which is mirrored. */
  overlays(c: C, p: RT, face?: number): void {
    const f = face ?? (p.dirt ? Math.min(p.side, p.dirt.length - 1) : 0);
    if (p.dirt && p.dirt[f]) {
      c.save();
      if (face === 1 && this.twoFaced(p.def)) c.scale(-1, 1);
      c.clip(p.def.shape);
      drawGrime(c, p.dirt[f]);
      c.restore();
    }
    if (p.shine > 0) {
      // a band of light sweeping across the freshly cleaned face
      c.save();
      c.clip(p.def.shape);
      const span = p.def.w + p.def.h;
      const x = -span * 0.6 + p.shine * span * 1.2;
      const g = c.createLinearGradient(x - 18, -p.def.h / 2, x + 18, p.def.h / 2);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, `rgba(255,255,255,${0.75 * Math.sin(p.shine * Math.PI)})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = g;
      c.fill(p.def.shape);
      c.restore();
    }
    if (p.broken && !p.fixed && (p.state === 'out' || p.seen)) {
      c.save();
      c.clip(p.def.shape);
      const g = c.createRadialGradient(0, 0, 2, 0, 0, Math.max(p.def.w, p.def.h) * 0.5);
      g.addColorStop(0, 'rgba(20,10,5,0.55)');
      g.addColorStop(1, 'rgba(20,10,5,0)');
      c.fillStyle = g;
      c.fill(p.def.shape);
      c.restore();
    }
  }

  drawPartTray(c: C, p: RT): void {
    const s = this.trayPos(p);
    const sc = this.traySc(p);
    c.save();
    c.translate(s.x, s.y);
    const sc2 = sc * (1 + p.pop * 0.024);
    c.rotate(s.rot + Math.sin(this.time * 50) * p.wig * 0.06);
    c.scale(sc2 * p.flipX, sc2);
    const bb=shapeBounds(p.def);
    c.translate(-(bb.x0+bb.x1)/2,-(bb.y0+bb.y1)/2);
    p.def.draw(c, this.ds(p));
    this.overlays(c, p);
    c.restore();
    // badges
    const bx = s.x + Math.min(p.def.w * sc * 0.5, s.w * 0.4), by = s.y - Math.min(p.def.h * sc * 0.5, s.h * 0.42);
    if (!p.dirt && p.broken && !p.fixed) badge(c, bx, by, view.U, 'broken', this.time, this.jobGlyph(p));
    else if (p.dirt) badge(c, bx, by, view.U * 0.85, 'dirty', this.time);
    // fittable glow in rebuild
    if (this.phase === 'rebuild' && this.showAssemblyGuide(p) && this.canFit(p) && this.drag.rt !== p) {
      c.save();
      c.globalAlpha = 0.25 + 0.2 * Math.sin(this.time * 4);
      c.fillStyle = '#fff6c8';
      c.beginPath(); c.ellipse(s.x, s.y + 4, s.w * 0.42, s.h * 0.4, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }

  drawPartFree(c: C, p: RT): void {
    c.save();
    c.globalAlpha = p.alpha;
    // lifted shadow
    if (p.lift > 0.01) {
      c.save();
      c.translate(p.x - 10 * p.lift * view.U, p.y + 18 * p.lift * view.U);
      c.rotate(p.rot);
      c.scale(p.sc, p.sc);
      c.fillStyle = `rgba(10,20,50,${0.25 * p.lift})`;
      c.fill(p.def.shape);
      c.restore();
    }
    c.translate(p.x, p.y);
    c.rotate(p.rot + Math.sin(this.time * 50) * p.wig * 0.06);
    c.scale(p.sc * p.flipX, p.sc);
    const inDev = p.state === 'in' && this.drag.rt !== p;
    p.def.draw(c, this.ds(p, inDev));
    this.overlays(c, p);
    c.restore();
  }

  drawFocus(c: C): void {
    const p = this.focus!;
    const { W, H, U } = view;
    // dim the bench
    c.fillStyle = 'rgba(15,25,45,0.35)';
    c.fillRect(0, 0, W, H);
    this.drawPartFree(c, p);
    if (!p.dirt) { this.focusUI(c); return; }
    const tp = this.toolPos;
    if (this.chosen && !tp.rest && !skin(`tool_${this.chosen}`)) {
      if (this.chosen === 'brush') drawBrush(c, tp.x, tp.y, U * 1.15, tp.rest ? 0 : -0.15, tp.scrub);
      else if (this.chosen === 'sponge') drawSponge(c, tp.x, tp.y, U * 1.2, tp.rest ? 0 : -0.1, tp.scrub);
      else if (this.chosen === 'cloth') drawCloth(c, tp.x, tp.y, U * 1.2, tp.rest ? 0 : -0.1, tp.scrub);
    }
    void W; void H;
    this.focusUI(c);
  }

  // ---------------- hints ----------------

  /**
   * The very next thing to do to get through the current step, and where:
   * `at` = the spot to act on (the screw to turn, the part to take, the dirt left),
   * `grab` = the tool to pick up for it, `dest` = where a dragged part goes,
   * `flip` = nothing left on this face. `from`/`to`/`tap`/`msg` drive the
   * first-two-customers tutorial hand.
   */
  suggestion(): Hint | null {
    const U = view.U;
    if (this.mini || this.phase === 'done') {
      return null;
    }
    const handle = () => { const d = this.driverRest(); return { x: d.x + Math.cos(d.ang) * 70 * U, y: d.y + Math.sin(d.ang) * 70 * U }; };
    if (this.focus) {
      const p = this.focus;
      const st = this.step();
      if (!p.dirt || !st) return null;
      // the spot that needs this step most
      const w = worstFor(p.dirt[Math.min(p.side, p.dirt.length - 1)], st.goal);
      const at = !w ? {x:p.x,y:p.y} : this.g3.ok ? this.g3.cleanScreen(p, w.x, w.y)
        : { x: p.x + w.x * p.sc * p.flipX, y: p.y + w.y * p.sc };
      const msg = t(stepKeys(st).hint);
      const slot=this.host.tutorial ? p.stepI : this.rack.indexOf(st.tool)%3;
      const r = {x:this.slotX(slot),y:view.H*.845};
      // The contact patch is above the finger for both rubbing and spraying.
      return { at, grab: r, from: r, to: { x: at.x, y: Math.min(view.H*.71,at.y + ABOVE_FINGER * U) }, msg };
    }
    if (this.phase === 'apart') {
      const vis = this.parts.filter((p) => p.state === 'in' && this.visibleOnSide(p) && this.canRemove(p));
      // a screw the driver can really turn now: nothing on top of it
      const sc = vis.find((p) => p.def.kind === 'screw' && this.isTopAt(p));
      if (sc) { const h = this.home(sc); return { at: h, grab: handle(), from: handle(), to: h, msg: t('dragScrewdriver') }; }
      // a part that is free and on top where the finger would grab it
      const free = vis.filter((p) => p.def.kind !== 'screw').sort((a, b) => b.def.z - a.def.z);
      const pool=this.parts.filter(p=>p.state==='in'&&!p.anim&&this.visibleOnSide(p)).sort((a,b)=>b.def.z-a.def.z);
      for(const part of free){
        const h=this.g3.ok?this.g3.grip(part,pool):this.home(part);
        if(!h)continue;
        const s = this.trayPos(part);
        return { at: h, dest: { x: s.x, y: s.y }, from: h, to: { x: s.x, y: s.y }, msg: t('dragPart') };
      }
      if (this.L.device.hasBack) return { at: this.center, flip: true, tap: this.center, dbl: true, msg: t('doubleTap') };
    }
    if (this.phase === 'repair') {
      // any job will do: the topmost broken or dirty part on the mat
      const b = this.parts.filter((p) => p.state === 'out' && ((p.broken && !p.fixed) || p.dirt)).sort((a, q) => q.tz - a.tz)[0];
      if (b?.dirt && this.host.tutorial) {
        const from=this.trayPos(b), to=this.focusPos();
        return {at:to,from,to,dest:to,msg:t('dragDirty')};
      }
      if (b) { const s = this.trayPos(b); return { at: s, tap: s, msg: t(!b.dirt && b.broken && !b.fixed ? 'tapBroken' : 'tapDirty') }; }
    }
    if (this.phase === 'rebuild') {
      const fit = this.parts.filter((p) => this.showAssemblyGuide(p) && this.canFit(p));
      const fastener=fit.find(p=>p.def.kind==='screw' && this.visibleOnSide(p));
      if(this.host.tutorial && fastener && this.dishScrews>0){
        const at=this.home(fastener);
        return {at,grab:handle(),from:handle(),to:at,msg:t('fitScrew')};
      }
      const part = fit.find((p) => p.def.kind !== 'screw');
      if (part) { const s = this.trayPos(part); const h = this.home(part); return { at: s, dest: h, from: s, to: h, msg: t('dragBack') }; }
      const sc = fit.find((p) => p.def.kind === 'screw' && this.visibleOnSide(p));
      if (sc) { const h = this.home(sc); return { at: h, grab: handle(), from: handle(), to: h, msg: t('dragScrewdriver') }; }
      if (fit.length && this.L.device.hasBack) return { at: this.center, flip: true, tap: this.center, dbl: true, msg: t('doubleTap') };
    }
    return null;
  }

  drawHints(c: C): void {
    if (this.driver.busy || this.mini || this.repairTransition) return;
    const drag=this.drag;
    if (this.host.tutorial && this.phase==='repair' && drag.kind==='part' && drag.from==='tray' && drag.rt?.dirt) {
      const target=this.focusPos();
      c.save();
      c.lineWidth=3*view.U;
      c.setLineDash([7*view.U,5*view.U]);
      c.strokeStyle='#fff4b9';
      c.beginPath();c.arc(target.x,target.y,55*view.U,0,Math.PI*2);c.stroke();
      c.restore();
      return;
    }
    const apart=this.phase==='apart' && !this.focus;
    if(!['none','spin','rotateClean'].includes(drag.kind))return;
    if(this.focus && (!this.focusReady || this.chosen || !this.focus.dirt))return;
    if(apart && this.rotateCue>0 && !this.hintT){
      const y=view.H*.44;
      const from={x:view.W*.07,y},to={x:view.W*.65,y};
      this.drawTutorial(c,{at:to,from,to,msg:t('spinHint')},2.9-this.rotateCue);
      return;
    }
    const early=this.host.tutorial;
    const rebuild=this.phase==='rebuild' && !this.focus;
    const interval=early ? (apart ? this.host.apartGuideInterval??5 : 5) : this.guideDelay;
    const elapsed=apart ? this.apartWait : rebuild ? this.assemblyWait : this.stalled;
    const since=early && !apart ? (rebuild ? elapsed : this.idle)-1.6 : elapsed-interval;
    const cycle=since%interval;
    const duration=interval===2 ? 1.45 : 2.9;
    const repeat=!early || apart || !!this.focus;
    const auto=(early || !!this.host.guideDelay) && since>=0 && (!repeat || cycle<duration);
    if(!auto && this.hintT<=0)return;
    if(this.focus && !early){
      if(auto && this.cleanSideDone && this.focus.dirt?.length===2 && !stepDone(this.focus.dirt[1-this.focus.side],this.step()!)){
        const {x,y}=this.focus,span=view.W*.24,to={x:x+span,y};
        this.drawTutorial(c,{at:to,from:{x:x-span,y},to,msg:t('spinHint')},cycle);
        return;
      }
      const page=Math.floor(this.rack.indexOf(this.tool)/3);
      if(page>=0 && this.rackPage!==page){
        // Show the right shelf once per cue, without fighting manual paging.
        if(cycle<.15 || this.hintT>4.35)this.rackPage=page;
        else return;
      }
    }
    const s=this.suggestion();
    if(!s)return;
    const fade=repeat ? Math.min(cycle,duration-cycle) : since;
    c.save();
    c.globalAlpha*=Math.max(auto ? clamp(fade*5,0,1) : 0, Math.min(1,this.hintT*2));
    if(early || auto)this.drawTutorial(c,s,auto ? (repeat ? cycle : since) : this.time);
    else this.drawTarget(c,s);
    c.restore();
  }

  drawTutorial(c: C, s: Hint, clock: number): void {
    const U = view.U;
    const ph = (clock * 0.7) % 1;
    if (s.from && s.to) {
      const k = ease.inOutSine(clamp((ph - 0.15) / 0.65, 0, 1));
      const x = s.from.x + (s.to.x - s.from.x) * k, y = s.from.y + (s.to.y - s.from.y) * k;
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.setLineDash([5 * U, 7 * U]);
      c.lineWidth = 2.5 * U;
      c.beginPath(); c.moveTo(s.from.x, s.from.y); c.lineTo(s.to.x, s.to.y); c.stroke();
      c.setLineDash([]);
      hand(c, s.at.x, s.at.y, U, ph < .5 ? 1 : 0);
      guideFinger(c,x,y,U,ph < .15 || ph > .8 ? 1 : 0);
      const top=Math.min(s.from.y,s.at.y);
      const labelY=top < view.H*.22 ? top+58*U : top-42*U;
      pill(c,view.W/2,labelY,s.msg,14*U,c.globalAlpha);
    } else if (s.tap) {
      const press = s.dbl ? ((ph < 0.1 || (ph > 0.2 && ph < 0.3)) ? 1 : 0) : ph < 0.15 ? 1 : 0;
      hand(c, s.tap.x + 6 * U, s.tap.y + 8 * U, U * 1.15, press);
      guideFinger(c,s.tap.x,s.tap.y,U,press);
      if (press) {
        c.strokeStyle = 'rgba(255,255,255,0.7)';
        c.lineWidth = 2.5 * U;
        c.beginPath(); c.arc(s.tap.x, s.tap.y, 18 * U, 0, Math.PI * 2); c.stroke();
      }
      pill(c, clamp(s.tap.x, 110 * U, view.W - 110 * U), s.tap.y - 50 * U, s.msg, 14 * U, 1);
    }
  }

  /** The bulb's hint: a pulsing ring on the spot, a hand tapping it and what to do there. */
  drawTarget(c: C, s: Hint): void {
    const U = view.U;
    const pulse = (this.time * 1.6) % 1;
    const ring = (x: number, y: number, r: number, col: string, dashed = false) => {
      c.save();
      c.strokeStyle = col;
      c.lineWidth = 3 * U;
      if (dashed) { c.setLineDash([5 * U, 5 * U]); c.lineDashOffset = -this.time * 20; }
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
      c.restore();
    };
    // where a dragged thing goes: a dashed ring and a faint path
    if (s.dest) {
      c.save();
      c.globalAlpha *= 0.5;
      c.strokeStyle = 'rgba(255,255,255,0.7)';
      c.lineWidth = 2 * U;
      c.setLineDash([4 * U, 8 * U]);
      c.beginPath(); c.moveTo(s.at.x, s.at.y); c.lineTo(s.dest.x, s.dest.y); c.stroke();
      c.restore();
      ring(s.dest.x, s.dest.y, 20 * U, 'rgba(255,255,255,0.85)', true);
    }
    // the tool to pick up for it
    if (s.grab) ring(s.grab.x, s.grab.y, 24 * U, 'rgba(255,226,120,0.75)', true);
    // the spot itself
    const { x, y } = s.at;
    const r = 18 * U;
    c.save();
    c.globalAlpha *= 1 - pulse;
    ring(x, y, r + pulse * 18 * U, '#ffd23f');
    c.restore();
    ring(x, y, r, '#ffffff');
    c.fillStyle = 'rgba(255,210,63,0.25)';
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    if (s.flip) text(c, '↻', x, y + 1, 20 * U, '#ffffff', { font: 'bold', stroke: 'rgba(0,0,0,0.4)', strokeW: 3 * U });
    // a hand tapping right on it (a double tap for a flip)
    const ph = (this.time * 0.9) % 1;
    const press = s.flip ? (ph < 0.1 || (ph > 0.2 && ph < 0.3) ? 1 : 0) : ph < 0.18 ? 1 : 0;
    hand(c, x + 6 * U, y + 8 * U - (1 - press) * 6 * U, U * 1.15, press);
    // and what to do there, above the spot (below it when the spot is up by the HUD)
    const above = y - r - 34 * U;
    const py = above > view.top + 150 * U ? above : y + r + 86 * U;
    pill(c, clamp(x, 110 * U, view.W - 110 * U), py, s.msg, 14 * U, 1);
  }

  // ---------------- hint bulb ----------------

  /** The bulb shows whenever there is a next step to show. */
  bulbOn(): boolean {
    if (this.mini) return this.mini.winT < 0 && !!this.mini.game.hint;
    if(this.phase==='rebuild' && this.host.delayedAssembly)return this.parts.some(p=>!p.anim && this.canFit(p));
    return this.suggestion() !== null;
  }

  useHint(): void {
    sfx.tap();
    haptic(10);
    if (this.mini) { this.mini.hintT = 4.5; this.mini.idle = 0; return; }
    if (this.focus?.dirt?.length === 2 && this.cleanSideDone) this.turnClean();
    if(this.focus && !this.host.tutorial)this.rackPage=Math.max(0,Math.floor(this.rack.indexOf(this.tool)/3));
    this.hintT = 4.5;
  }

  // ---------------- input ----------------

  hitDevice(x: number, y: number, lift = false): RT | null {
    // Side labels locate screw heads, but a bumper can wrap around the
    // edge. Let the frontmost mesh decide which surface a finger touched.
    const vis = this.parts
      .filter((p) => p.state === 'in' && !p.anim && (this.visibleOnSide(p)
        || (lift && this.g3.ok && p.def.kind !== 'screw')))
      .sort((a, b) => b.def.z - a.def.z);
    if (this.g3.ok) return lift ? this.g3.pickForLift(x, y, vis) : this.g3.pick(x, y, vis);
    const g = mainCtx;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    let hit: RT | null = null;
    for (const p of vis) {
      const h = this.home(p);
      const lx = (x - h.x) / (this.k * this.flipK), ly = (y - h.y) / this.k;
      const pad = p.def.kind === 'screw' ? 1 : 0;
      if (pad || g.isPointInPath(p.def.shape, lx, ly)) {
        if (pad && Math.hypot(lx, ly) > SCREW_R + 6) continue;
        hit = p;
        break;
      }
    }
    g.restore();
    return hit;
  }

  hitTray(x: number, y: number): RT | null {
    const cands = this.parts.filter((p) => p.state === 'out' && p.def.kind !== 'screw' && !p.anim && p !== this.focus);
    // the actual model under the finger, nearest to the camera = the one on top
    const hit = this.g3.ok ? this.g3.pickTray(x, y, cands) : null;
    if (hit) return hit;
    // through a hole (a bezel, a ring) or without WebGL: the part's footprint, topmost first
    let nearest:RT|null=null, best=Infinity;
    for (const p of cands) {
      const s = this.trayPos(p);
      const hw = Math.max(16 * view.U, s.w / 2);
      const hh = Math.max(16 * view.U, s.h / 2);
      const gap=Math.hypot(Math.max(0,Math.abs(x-s.x)-hw),Math.max(0,Math.abs(y-s.y)-hh));
      if(gap<8*view.U && gap<best){best=gap;nearest=p;}
    }
    return nearest;
  }

  inDeviceArea(x: number, y: number): boolean {
    const cc = this.center;
    return Math.abs(x - cc.x) < (this.L.device.w * this.k) / 2 + 20 && Math.abs(y - cc.y) < (this.L.device.h * this.k) / 2 + 20;
  }

  down(x: number, y: number): void {
    this.idle = 0;
    if (this.mini) { this.mini.down(x, y); return; }
    if (this.repairTransition) return;
    const { W, U } = view;
    this.drag = { kind: 'none', sx: x, sy: y, ox: 0, oy: 0, px: x, py: y, moved: false, from: 'device' };

    if (this.phase==='done') return;
    if (this.focus) {
      if (this.focus.dirt) {
        const tp = this.toolPos;
        const shelf=y>=view.H*.74;
        if (!shelf) {
          this.drag.kind = 'rotateClean';
          this.cleanTargetAngle = this.cleanAngle;
          this.cleanTargetPitch = this.cleanPitch;
          this.spinRate = 0;
          return;
        }
        if (!this.host.tutorial && (x < W*.135 || x > W*.865)) {
          this.rackPage=1-this.rackPage;
          sfx.flip();
          return;
        }
        const slot = Math.round((x-this.slotX(0))/this.slotWidth());
        if(this.host.tutorial && slot !== this.focus.stepI){
          if(this.rack[slot]){stepError(this.slotX(slot),view.H*.8);sfx.error();haptic(18);}
          return;
        }
        const choice = this.rack[this.rackPage*3+slot];
        if (!choice) return;
        this.toolSeconds=0;
        this.chosen = choice;
        this.rejectedUntil = 0;
        this.wrongOnce = false;
        this.drag.kind = 'tool';
        tp.rest = false;
        // it rises from its place in the rack to its height above the finger
        tp.x = x; tp.y = y;
        this.toolAt = { x, y: y - this.toolLift() };
        this.lastRub = undefined;
        this.toolTravel = 0;
        sfx.lift();
      }
      return;
    }

    // A new touch catches any remaining momentum on the mat.
    this.stopSpin();
    const tp = y>=view.H*.54 && y<view.H*.845 ? this.hitTray(x,y) : null;
    // screwdriver?
    const d = this.driver;
    const along = clamp((x-d.x)*Math.cos(d.ang)+(y-d.y)*Math.sin(d.ang),0,137*U);
    const onDriver = dist(x,y,d.x+Math.cos(d.ang)*along,d.y+Math.sin(d.ang)*along)<Math.max(20,28*U);
    if (!tp && !d.busy && onDriver) {
      this.drag.kind = 'driver';
      d.rest = false;
      d.held = true;
      d.x = x - 18 * U; d.y = y - 44 * U;
      d.ang = 0.95;
      sfx.lift();
      haptic(8);
      return;
    }
    // double-tap to flip
    const now = this.time;
    const dbl = now - this.lastTap.t < 0.32 && dist(x, y, this.lastTap.x, this.lastTap.y) < 40 * U;
    this.lastTap = { t: now, x, y };
    if (!tp && dbl && this.L.device.hasBack && this.inDeviceArea(x, y) && (this.phase === 'apart' || this.phase === 'rebuild')) {
      this.lastTap.t = -1;
      cancelTag('blocked');
      this.flip();
      return;
    }

    // device part
    const hit = tp ? null : this.hitDevice(x, y, this.phase === 'apart');
    if (hit && this.phase === 'apart') {
      if (hit.def.kind === 'screw') {
        this.startSpin(() => {
          this.mistakes++; if(this.host.tutorial) toast(t('dragScrewdriver'), W / 2, this.center.y - this.L.device.h * this.k * 0.5 - 26 * U, 14 * U);
          hit.wig = 1;
        });
        return;
      }
      if (!this.canRemove(hit)) {
        const b = this.blockers(hit);
        const msg = b.some((q) => q.def.kind === 'screw') ? t('screwsFirst') : t('first', tr(b[0].def.name));
        // wait a beat: this tap may be the first half of a double-tap flip
        const blocked = () => {
          this.mistakes++; if(this.host.tutorial) toast(msg, W / 2, this.center.y - this.L.device.h * this.k * 0.5 - 26 * U, 14 * U);
          hit.wig = 1;
          sfx.error();
          haptic(25);
        };
        // a drag on it turns the gadget instead; a plain tap explains what is in the way
        this.startSpin(() => {
          if (this.L.device.hasBack) wait(0.3, () => { if (this.lastTap.t >= 0) blocked(); }, 'blocked');
          else blocked();
        });
        return;
      }
      const h = this.home(hit);
      this.drag.kind = 'part';
      this.drag.rt = hit;
      this.drag.from = 'device';
      this.drag.ox = h.x - x; this.drag.oy = h.y - y;
      hit.anim = true;
      emit('ring', h.x, h.y, 1, { color: 'rgba(255,255,255,0.75)', size: 34 * U, life: 0.3, speed: 0 });
      hit.x = h.x; hit.y = h.y; hit.sc = this.fittedScale; hit.rot = -this.heading; hit.flipX = this.g3.ok ? 1 : this.flipK; hit.alpha = 1;
      hit.seated = 1;
      tween(hit, { lift: 1, seated: 0 }, 0.16, ease.smooth, undefined, 'grab');
      sfx.lift();
      haptic(8);
      return;
    }

    // tray part
    if (tp) {
      // whatever is touched comes to the top of the pile, and can always be dragged aside
      tp.tz = ++this.topZ;
      let job: (() => void) | undefined;
      // Supply jobs open the shop after disassembly, before any parts can be repaired.
      if (this.phase === 'apart' || this.phase === 'repair' || this.phase === 'clean') job = () => {
        if (this.phase === 'apart' && this.host.needsSupplies) { tp.wig = 1; return; }
        if (tp.dirt) this.openClean(tp);
        else if (tp.broken && !tp.fixed) this.openRepair(tp);
        else { tp.wig = 1; if (this.host.tutorial && this.phase !== 'apart') toast(t('nothingHere'), W / 2, view.H * 0.64, 14 * U); }
      };
      const rebuild = this.phase === 'rebuild';
      if (rebuild && tp.def.side !== 'A' && tp.def.side !== this.viewSide && this.canFit(tp)) this.flip();
      const s = this.trayPos(tp);
      this.drag.kind = 'part';
      this.drag.rt = tp;
      this.drag.from = 'tray';
      this.drag.tap = job;
      this.drag.ox = s.x - x; this.drag.oy = s.y - y;
      tp.anim = true;
      tp.seated = 0;
      tp.x = s.x; tp.y = s.y; tp.sc = this.traySc(tp); tp.rot = s.rot; tp.flipX = 1; tp.alpha = 1;
      // rebuilding: it grows to its fitted size on the way to the gadget; otherwise it just lifts
      tween(tp, rebuild ? { lift: 1, sc: this.fittedScale * 0.93, rot: -this.heading } : { lift: 0.55, sc: this.traySc(tp) * 1.05 }, 0.19, ease.smooth, undefined, 'grab');
      emit('ring', s.x, s.y, 1, { color: 'rgba(255,255,255,0.7)', size: 26 * U, life: 0.3, speed: 0 });
      sfx.lift();
      haptic(8);
      return;
    }

    // empty mat (or the gadget itself): turn it
    this.startSpin();
  }

  /** Begin turning the gadget with the finger; `tapOnly` runs if the finger never moved. */
  startSpin(tapOnly?: () => void): void {
    if (!this.g3.ok) { tapOnly?.(); return; }
    this.drag.kind = 'spin';
    this.drag.blocked = tapOnly;
    this.stopSpin();
  }

  move(x: number, y: number): void {
    if (this.mini) { this.mini.move(x, y); return; }
    const U = view.U;
    const dr = this.drag;
    const dx = x - dr.px, dy = y - dr.py;
    dr.px = x; dr.py = y;
    if (dist(x, y, dr.sx, dr.sy) > 6) dr.moved = true;
    if (dr.kind === 'none') return;
    this.idle = 0;
    if (dr.kind === 'rotateClean' && this.focus?.dirt) {
      this.cleanTargetAngle -= dx * 5.6 / view.W;
      if (!this.g3.ok && this.focus.dirt.length === 1) this.cleanTargetAngle = clamp(this.cleanTargetAngle, -.98, .98);
      this.cleanTargetPitch = clamp(this.cleanTargetPitch + dy * 3.5 / view.H, -.85, 1.38);
      return;
    }
    if (dr.kind === 'part' && dr.rt) {
      dr.tx = x + dr.ox; dr.ty = y + dr.oy;
      return;
    }
    if (dr.kind === 'spin') {
      if (!dr.moved) return;
      if (this.driver.busy) return;
      // sideways turns it on the mat; up/down tips it to show the sides and the bottom
      cancelTag('pose');
      this.rotateCue=0;
      this.g3.turn(dx, dy);
      this.spinAt = this.time;
      this.spinDx += dx;
      this.spinDy += dy;
      return;
    }
    if (dr.kind === 'driver') {
      const d = this.driver;
      if (d.busy) return;
      const previous = {x:d.x,y:d.y};
      d.x = x - 18 * U; d.y = y - 44 * U;
      this.tryScrew(d.x,d.y,31,previous);
      return;
    }
    if (dr.kind === 'tool') {
      this.toolAt = { x, y: y - this.toolLift() };
      this.toolTravel += Math.hypot(dx, dy);
      this.checkTool(x, y - ABOVE_FINGER * U);
    }
  }

  up(x: number, y: number): void {
    if (this.mini) { this.mini.up(x, y); return; }
    const dr = this.drag;
    if (dr.kind === 'part' && dr.rt && dr.tx !== undefined && dr.ty !== undefined) { dr.rt.x = dr.tx; dr.rt.y = dr.ty; }
    const U = view.U;
    if (dr.kind === 'part' && dr.rt) {
      cancelTag('grab');
      const p = dr.rt;
      if (dr.from === 'device') {
        // Measure the finger stroke, even when the last move and release
        // arrive in one frame. A narrow clip needs only a short pull.
        const shortEdge = Math.min(p.def.w, p.def.h) * this.fittedScale;
        const maxPull = p.def.mat === 'pcb' || p.def.carrier ? 17 : 34;
        const pull = clamp(shortEdge * .35, 12 * U, maxPull * U);
        if (dist(x, y, dr.sx, dr.sy) >= pull) this.removePart(p);
        else this.returnHome(p);
      } else if (dr.moved && this.phase==='repair' && p.dirt && y < view.H*.54) {
        // A lift out of the tray starts cleaning without snapping back to the slot.
        this.openClean(p,true);
      } else if (!dr.moved) {
        // a tap: settle back and do the part's job
        const s = this.trayPos(p);
        tween(p, { x: s.x, y: s.y, rot:s.rot, sc: this.traySc(p), lift: 0 }, 0.12, ease.outCubic, () => { p.anim = false; dr.tap?.(); });
      } else {
        const h = this.home(p);
        // A drop in the tray is always a rearrangement. Accept either the
        // finger or the centre of the piece when aiming at a small socket.
        const nearGadget = y < view.H*.55 && (dist(p.x,p.y,h.x,h.y)<85*U ||
          dist(x,y,h.x,h.y)<65*U || this.inDeviceArea(x,y) || this.inDeviceArea(p.x,p.y));
        if (this.phase === 'rebuild' && this.canFit(p) && nearGadget) this.fitPart(p);
        else {
          if (this.phase === 'rebuild' && nearGadget && !this.canFit(p)) {
            const b = this.fitBlockers(p);
            this.mistakes++; if(this.host.tutorial) toast(t('first', tr(b[0].def.name)), view.W / 2, this.center.y - this.L.device.h * this.k * 0.5 - 26 * U, 14 * U);
            sfx.error();
            haptic(25);
            this.toSlot(p);
          } else this.dropOnMat(p);
        }
      }
    }
    if (dr.kind === 'driver') {
      // The tip sits above the finger for visibility. Also accept a direct
      // drop on the screw indicated by the tutorial, within a tighter radius.
      if (!this.driver.busy && (dr.moved || dist(x,y,dr.sx,dr.sy)>6)) {
        const tip={x:x-18*U,y:y-44*U};
        this.tryScrew(x,y,25);
        if(!this.driver.busy)this.tryScrew(tip.x,tip.y,34,{x:this.driver.x,y:this.driver.y},true);
      }
      this.driver.held = false;
      this.screwNope = null;
      if (!this.driver.busy) this.driver.rest = true;
    }
    if (dr.kind === 'tool') { this.glideTool(1); this.releaseTool(); }
    // Keep the inspected angle when the finger lifts.
    if (dr.kind === 'spin') {
      if (!dr.moved) { this.stopSpin(); dr.blocked?.(); }
      // a finger that came to rest before lifting does not fling
      else if (this.time - this.spinAt > 0.1) this.stopSpin();
    }
    this.drag = { kind: 'none', sx: 0, sy: 0, ox: 0, oy: 0, px: 0, py: 0, moved: false, from: 'device' };
  }

  // ---------------- actions ----------------

  flip(): void {
    if (!this.L.device.hasBack || this.driver.busy) return;
    sfx.flip();
    haptic(10);
    if (this.g3.ok) {
      // a real roll in 3D; the face that ends up toward you decides the side
      this.stopSpin();
      cancelTag('pose');
      this.g3.flip();
      return;
    }
    animate(0.36, (k) => {
      this.flipK = Math.cos(k * Math.PI);
      if (k >= 0.5 && this.flipK <= 0 && !this.flipMid) {
        this.flipMid = true;
        this.viewSide = this.viewSide === 'F' ? 'B' : 'F';
      }
      this.flipK = Math.abs(this.flipK);
    }, ease.inOutSine, () => { this.flipK = 1; this.flipMid = false; });
  }
  flipMid = false;

  returnHome(p: RT): void {
    const h = this.home(p);
    tween(p, { x: h.x, y: h.y, rot: -this.heading, lift: 0, seated: 1 }, 0.18, ease.smooth, () => { p.anim = false; });
  }

  // One completion per operation. A concealed fastener becomes a new batch
  // only after its cover has been removed (reverse order on the way back).
  private partsDone=new Set<Phase>();
  private assemblyHeart(screws:boolean,x:number,y:number){
    const apart=this.phase==='apart';
    if(!apart&&this.phase!=='rebuild')return;
    if(screws){
      if(this.parts.some(p=>p.def.kind==='screw'&&(apart?this.canRemove(p):this.canFit(p))))return;
    }else{
      if(this.partsDone.has(this.phase)||this.parts.some(p=>p.def.kind!=='screw'&&p.state===(apart?'in':'out')))return;
      this.partsDone.add(this.phase);
    }
    stepHeart(x,y);
  }

  removePart(p: RT): void {
    this.rotateCue=0;
    this.apartWait = 0;
    p.state = 'out';
    p.spot = null;
    p.seen = true;
    sfx.whoosh();
    haptic(12);
    this.toSlot(p, () => {
      const slot=this.trayPos(p);
      this.assemblyHeart(false,slot.x+slot.w*.4,slot.y-slot.h*.45);
      if (this.phase === 'apart' && this.countIn() === 0) this.advance();
    });
  }

  /** Put a carried part down where it is (clamped to the mat), with a little landing. */
  dropOnMat(p: RT): void {
    const c = this.clampSpot(p);
    const rot = this.arrangeTray(p).rot;
    p.spot = { x: c.x, y: c.y, rot };
    p.tz = ++this.topZ;
    tween(p, { x: c.x, y: c.y, sc: this.traySc(p), rot, lift: 0, flipX: 1 }, 0.18, ease.smooth, () => {
      p.anim = false;
      this.land(c.x, c.y, p);
    });
  }

  /** Landing on the mat: bounce, a puff of dust, a soft thud. */
  land(x: number, y: number, p: RT): void {
    const U = view.U;
    p.pop = 1;
    sfx.place(p.def.mat);
    haptic(10);
    if (!p.polished) emit('dust', x, y + 8 * U, 4, { color: 'rgba(235,222,195,0.58)', speed: 90 * U, size: 2.4 * U, life: 0.42, spread: Math.PI });
  }

  toSlot(p: RT, done?: () => void): void {
    const s = this.trayPos(p);
    p.anim = true;
    p.tz = ++this.topZ;
    // Carry the weight over the mat first, then lower it. A near drop stays small.
    const x = p.x, y = p.y, rot = p.rot, lift = p.lift, sc = p.sc;
    const seat = p.seated;
    const reach = Math.min(1, dist(x, y, s.x, s.y) / (280 * view.U));
    const turn = Math.atan2(Math.sin(s.rot - rot), Math.cos(s.rot - rot));
    const endSc = this.traySc(p);
    animate(0.19 + 0.17 * reach, (t) => {
      const glide = ease.smooth(t);
      const height = 4 * t * (1 - t) * reach;
      p.x = x + (s.x - x) * glide;
      p.y = y + (s.y - y) * glide - height * 24 * view.U;
      p.sc = sc + (endSc - sc) * glide;
      p.rot = rot + turn * glide;
      p.seated = seat * (1 - ease.smooth(Math.min(1, 2 * t)));
      p.lift = lift * (1 - t * t) + height * 0.38;
    }, ease.linear, () => {
      p.anim = false;
      p.rot = s.rot;
      this.land(s.x, s.y, p);
      done?.();
    });
  }

  fitPart(p: RT): void {
    const x = p.x, y = p.y, sc = p.sc, rot = p.rot, lift = p.lift;
    // A tray pick-up may already be rotating the gadget to its other face.
    // Follow the moving seat and align the part before pressing it in.
    animate(0.22, (t) => {
      const pos = this.home(p);
      const angle = -this.heading - rot;
      const k = ease.smooth(Math.min(1, t / 0.85));
      p.x = x + (pos.x - x) * k;
      p.y = y + (pos.y - y) * k;
      p.sc = sc + (this.fittedScale - sc) * k;
      p.rot = rot + Math.atan2(Math.sin(angle), Math.cos(angle)) * k;
      p.lift = lift * (1 - t * t);
      p.seated = k;
    }, ease.linear, () => {
      p.state = 'in';
      this.resetAssemblyGuide();
      p.anim = false;
      p.pop = 1;
      sfx.place(p.def.mat);
      this.assemblyHeart(false,p.x+p.def.w*this.fittedScale*.4,p.y-p.def.h*this.fittedScale*.4);
      haptic(18);
      emit('ring', p.x, p.y, 1, { color: 'rgba(255,244,190,0.8)', size: 36 * view.U, life: 0.31, speed: 0 });
      emit('spark', p.x, p.y, 4, { color: ['#ffe7aa', '#ffffff'], speed: 145 * view.U, size: 4 * view.U, life: 0.45 });
      if (this.phase === 'rebuild' && !this.driver.busy && this.countIn() === this.parts.length) this.advance();
    });
  }

  tryScrew(x = this.driver.x, y = this.driver.y, radius = 31, previous?:Pt, report=false): void {
    if (this.driver.busy || (this.phase!=='apart' && this.phase!=='rebuild')) return;
    const U = view.U, reach = Math.max(21,radius*U);
    const dx=x-(previous?.x??x),dy=y-(previous?.y??y),len2=dx*dx+dy*dy;
    let near:RT|null=null, blocked:RT|null=null, best=Infinity, miss=reach;
    for (const p of this.parts) {
      if (p.def.kind!=='screw' || p.anim || !this.visibleOnSide(p))continue;
      if (this.phase==='apart'?p.state!=='in':p.state!=='out')continue;
      const h=this.home(p);
      const dd=dist(x,y,h.x,h.y);
      let score=dd;
      if(dd>reach){
        // Fast finger motion can cross a small head between consecutive events.
        if(!len2)continue;
        const f=clamp(((x-h.x)*dx+(y-h.y)*dy)/len2,0,1);
        const pass=dist(x-dx*f,y-dy*f,h.x,h.y);
        if(pass>Math.max(10,14*U))continue;
        score=reach+pass+dd*.04;
      }
      if(score>=best)continue;
      const ready=this.phase==='apart'?this.canRemove(p)&&this.isTopAt(p):this.dishScrews>0&&this.canFit(p);
      if(ready){near=p;best=score}
      else if(dd<miss){blocked=p;miss=dd}
    }
    if(near){
      this.screwNope=null;
      if(this.phase==='apart')this.unscrew(near);else this.screwIn(near);
      return;
    }
    // Crossing a covered screw while travelling to the next one is not a mistake.
    if(!report||!blocked)return;
    near=blocked;
    // on a screw that can't turn yet: say why, once per screw
    if (this.phase === 'apart' && this.screwNope !== near) {
      this.screwNope = near;
      near.wig = 1;
      const h = this.home(near);
      const first = this.blockers(near)[0] ?? this.hitDevice(h.x, h.y);
      sfx.error();
      haptic(15);
      this.mistakes++; if(this.host.tutorial) toast(first && first !== near ? t('first', tr(first.def.name)) : t('takeAllApart'), view.W / 2, this.center.y - this.L.device.h * this.k * 0.5 - 26 * U, 14 * U);
    }
  }
  /** The screw the driver last bumped into without turning it (for one toast, not a stream). */
  screwNope: RT | null = null;

  /** A screw is reachable only if no part with a higher z covers it. */
  isTopAt(p: RT): boolean {
    const h = this.home(p);
    const top = this.hitDevice(h.x, h.y);
    return !top || top === p || top.def.z <= p.def.z;
  }

  /** A short toss. The slot and driver tip are stationary at hand-off. */
  private flyScrew(from: Pt, to: Pt, out: boolean, done: () => void): void {
    const U = view.U, dishSc = 0.75 * U / this.k;
    const f = { ...from, sc: out ? 1 : dishSc, turn: 0, tilt: 0 };
    this.flying.push(f);
    const rise = Math.min(80 * U, dist(from.x, from.y, to.x, to.y) * 0.23);
    animate(out ? 0.42 : 0.32, (t) => {
      const k = out ? t : ease.outQuad(t);
      const arc = 4 * k * (1 - k);
      f.x = from.x + (to.x - from.x) * k;
      f.y = from.y + (to.y - from.y) * k - rise * arc;
      f.sc = 1 + (dishSc - 1) * (out ? k : 1 - k) + 0.2 * arc;
      f.turn = (out ? -1 : 1) * k * Math.PI * 2;
      f.tilt = Math.sin(k * Math.PI) * 1.36;
    }, ease.linear, () => {
      this.flying.splice(this.flying.indexOf(f), 1);
      done();
    });
  }

  /** One mechanical cycle for both directions. Feed and driver follow each
   * ratchet stroke together. Neither part judders sideways in the housing. */
  private driveScrew(p: RT, out: boolean): void {
    const d = this.driver;
    const strokes = out ? 7 : 6;
    const press = this.drag.kind==='driver'?{x:this.drag.px,y:this.drag.py}:null;
    this.screw = p;
    this.screwFeed = out ? 0 : 8;
    const seat = this.home(p);
    tween(d, { stand: 1, x: seat.x, y: seat.y }, 0.13, ease.smooth, () => {
      sfx.ratchet(strokes);
      animate(strokes * 0.09, (t) => {
        // Slow briefly at each detent, but never reverse the screw.
        const a = Math.PI * 2 * strokes;
        const k = t - 0.62 * Math.sin(t * a) / a;
        d.twist = (out ? 1 : -1) * k * Math.PI * 4;
        d.prog = k;
        this.screwFeed = (out ? k : 1 - k) * 8;
        const h = this.home(p);
        d.x = h.x; d.y = h.y;
      }, ease.linear, () => {
        d.prog = d.twist = 0;
        this.screw = null;
        this.screwFeed = 0;
        haptic(14);

        if (out) {
          this.apartWait = 0;
          p.state = 'out';
          p.seen = true;
          this.flyScrew({ x: d.x, y: d.y }, this.dishPos(), true, () => {
            this.dishScrews++;
            sfx.screwIn();
          });
        } else {
          this.resetAssemblyGuide();
          sfx.clink();
          emit('spark', d.x, d.y, 3, { color: ['#fff', '#ffe3a6'], speed: 70 * view.U, size: 3 * view.U, life: 0.33 });
        }
        if(out && this.host.apartGuideInterval===2 && !this.rotationTaught &&
          !this.parts.some(q=>q.def.kind==='screw' && this.canRemove(q))){
          this.rotationTaught=true;
          this.rotateCue=2.9;
        }
        this.assemblyHeart(true,d.x+18*view.U,d.y-16*view.U);
        tween(d, { stand: 0 }, 0.12, ease.smooth, () => {
          d.busy = false;
          if (!d.held) d.rest = true;
          else if(this.drag.kind==='driver'){
            // The player may have moved on while the ratchet was turning.
            const x=this.drag.px-18*view.U, y=this.drag.py-44*view.U;
            if(press && dist(press.x,press.y,this.drag.px,this.drag.py)>18*view.U){d.x=x;d.y=y;this.tryScrew(x,y,24)}
          }
          if (this.phase === 'apart' && this.countIn() === 0) this.advance();
          if (this.phase === 'rebuild' && this.countIn() === this.parts.length) this.advance();
        });
      });
    });
  }

  unscrew(p: RT): void {
    this.driver.busy = true;
    this.driveScrew(p, true);
  }

  screwIn(p: RT): void {
    this.driver.busy = true;
    this.dishScrews--;
    sfx.whoosh();
    this.screw = p;
    this.screwFeed = 8;
    this.flyScrew(this.dishPos(), this.home(p), false, () => {
      p.state = 'in';
      this.driveScrew(p, false);
    });
  }

  /** Badge glyph for a hands-on job (none for the PCB puzzles, they keep the red bolt). */
  jobGlyph(p: RT): string | undefined {
    const k = this.jobs.get(p.def.id)?.kind;
    return k ? JOB_GLYPH[k] : undefined;
  }

  // During the two travel animations a second tap must not replace the active job.
  private repairTransition = false;
  openRepair(p: RT): void {
    if (this.repairTransition) return;
    this.repairTransition = true;
    const f = this.focusPos();
    p.anim = true;
    const s = this.trayPos(p);
    p.x = s.x; p.y = s.y; p.sc = this.traySc(p); p.rot = s.rot;
    sfx.whoosh();
    tween(p, { x: f.x, y: f.y, sc: this.focusSc(p), rot: 0, lift: 1 }, 0.36, ease.smooth, () => {
      wait(0.15, () => {
        const start = (spec: PuzzleSpec, next?: PuzzleSpec) => {
          this.mini = new Minigame(spec, {
            drawIron:this.g3.ok?this.g3.drawIron?.bind(this.g3):undefined,
            title: t('traceTitle', tr(p.def.name).toLowerCase()),
            tutorial: this.host.tutorial,
            guideDelay: this.host.guideDelay,
            onWin: () => {
              wait(0.05, () => {
                if (next) { start(next); return; }
                this.mini = null;
                p.fixed = true;
                p.pop = 1;
                emit('spark', f.x, f.y, 24, { color: ['#fff', '#c8f7a0', '#ffe28a'], speed: 240, size: 8 });
                toast(t('repaired'), view.W / 2, f.y + p.def.h * this.focusSc(p) * 0.5 + 30 * view.U, 16 * view.U);
                wait(0.8, () => {
                  this.toSlot(p, () => { this.repairTransition = false; this.afterJob(); });
                });
              });
            },
          });
        };
        start(this.jobs.get(p.def.id) ?? this.L.puzzle, this.L.finishing?.[p.def.id]);
      });
    });
  }

  openClean(p: RT, lifted=false): void {
    const f = this.focusPos();
    if(!lifted){
      const s = this.trayPos(p);
      p.x = s.x; p.y = s.y; p.sc = this.traySc(p); p.rot = s.rot;
    }
    p.anim = true;
    this.focusReady = false;
    this.spinRate = 0;
    this.cleanAngle = this.cleanPitch = this.cleanTargetAngle = this.cleanTargetPitch = 0;
    this.cleanZoom = this.cleanTarget = 1;
    this.focus = p;
    this.showStepDoneUntil=0;
    this.shuffleRack(p);
    const r = this.toolRest();
    this.toolPos = { x: r.x, y: view.H + 60, rest: true, scrub: 0 };
    // pick up where this face's recipe stands
    for (const f of p.dirt!) measure(f);
    this.beginStep(p);
    sfx.whoosh();
    tween(p, { x: f.x, y: f.y, sc: this.focusSc(p), rot: 0, lift: 0.4 }, 0.36, ease.smooth, () => { this.focusReady = this.focus === p; });
  }

  private cleanPoint(p: RT, x: number, y: number) {
    return this.g3.ok ? this.g3.cleanPoint(p, x, y)
      : { x: (x - p.x) / (p.sc * (p.side ? -1 : 1) * Math.max(.16, Math.abs(p.flipX))), y: (y - p.y) / p.sc };
  }

  private withinFace(p:RT, x:number, y:number) {
    const f=p.dirt?.[p.side];
    if (!f?.w) return Math.abs(x)<=p.def.w*.62 && Math.abs(y)<=p.def.h*.62;
    return x>=f.x0 && y>=f.y0 && x<=f.x0+f.w && y<=f.y0+f.h;
  }

  focusHit(x: number, y: number): boolean {
    const p = this.focus!;
    if ((this.g3.ok || p.dirt?.length === 2) && Math.abs(x-p.x) < p.def.w*p.sc*.55 + 18*view.U &&
        Math.abs(y-p.y) < p.def.h*p.sc*.55 + 18*view.U) return true;
    const pt = this.cleanPoint(p, x, y);
    return this.withinFace(p,pt.x,pt.y);
  }

  /** The direction from the spot being worked on out to where the tool is held. */
  aimTarget(): number {
    const p = this.focus;
    if (!p) return this.toolAim;
    const U = view.U;
    const tp = this.toolPos;
    const cy = tp.y + (this.step()?.mode === 'rub' ? 14 * U : 0);
    const r = Math.max(110 * U, Math.hypot(tp.x - p.x, cy - p.y));
    // out from the part's centre, always leaning up: it must not swing round as it crosses the middle
    return Math.atan2((cy - p.y) / r * 0.5 - 0.75, (tp.x - p.x) / r + 0.25);
  }

  /** The painted brush / sponge / cloth at the tool's spot; false if its art is not decoded. */
  drawRubTool(c: C, tool: ToolArt): boolean {
    const im = skin(`tool_${tool}`);
    if (!im) return false;
    const U = view.U;
    const tp = this.toolPos;
    const brush = tool === 'brush';
    const h = (brush ? 96 : 66) * U, w = (h * im.naturalWidth) / im.naturalHeight;
    const wob = tp.rest ? 0 : -0.11 + Math.sin(this.scrubPhase) * 0.055 * tp.scrub;
    const squash = tp.rest || brush ? 1 : 1 - Math.min(1, tp.scrub) * 0.05;
    c.save();
    c.translate(tp.x, tp.y + 14 * U); // the contact point
    c.fillStyle = 'rgba(10,20,40,0.22)';
    c.beginPath(); c.ellipse(-6 * U, 8 * U, w * 0.42, h * 0.12, 0, 0, Math.PI * 2); c.fill();
    // a brush's handle leans out the way the hand holds it; a sponge or cloth only turns a little
    c.rotate(brush ? this.toolAim + Math.PI / 2 + wob : Math.sin(this.toolAim + Math.PI / 4) * 0.24 + wob);
    c.scale(1 / squash, squash);
    // a brush stands on its bristles; a sponge or a cloth lies flat under the hand
    c.drawImage(im, -w / 2, brush ? -h * 0.96 : -h * 0.62, w, h);
    c.restore();
    return true;
  }

  /** The cleaning step the part in focus is on (null: none, or between faces). */
  step(): Step | null {
    const p = this.focus;
    if (!p?.dirt || !p.recipes) return null;
    return p.recipes[Math.min(p.side, p.recipes.length - 1)][p.stepI] ?? null;
  }

  /** How far the tool's centre is above the finger. Its working end (14 lower on a rubbing tool)
   *  is always ABOVE_FINGER up, so the finger does not hide what is being cleaned. */
  toolLift(): number {
    return (this.step()?.mode === 'spray' ? ABOVE_FINGER : ABOVE_FINGER + 14) * view.U;
  }

  /** Move the tool the share `k` of the way to where the finger wants it, cleaning along the way.
   *  Once a frame, however unevenly the touches arrive. */
  private glideTool(k: number): void {
    const tp = this.toolPos;
    if (this.drag.kind !== 'tool' || tp.rest || !this.focus) return;
    const dx = (this.toolAt.x - tp.x) * k, dy = (this.toolAt.y - tp.y) * k;
    if (Math.hypot(dx, dy) < 0.05) return;
    tp.x += dx; tp.y += dy;
    const work = this.toolTravel * k;
    this.toolTravel -= work;
    if (this.step()?.mode === 'rub') this.scrub(work, dx, dy);
  }

  /** Resolve the current goal without selecting a tool for the player. */
  beginStep(p: RT): void {
    this.stalled=this.bestCoverage=0;
    this.idle=0;
    const steps = p.recipes![Math.min(p.side, p.recipes!.length - 1)];
    while (p.stepI < steps.length && steps[p.stepI].goal instanceof Array && p.dirt!.every(f => stepDone(f, steps[p.stepI]))) p.stepI++;
    const st = steps[p.stepI];
    if (!st) { this.faceDone(p); return; }
    this.toolSeconds=0;
    this.prepareRim(p, st);
    this.tool = st.tool;
    this.chosen=null;this.hintT=0;this.spraying=0;
    this.rubPx = this.sprayCount = 0;
    this.toolPos.scrub = 0;
    this.faceStarts = p.dirt!.map(f => stepStart(f));
    this.toolBaseline = this.cleaningProgress(p, st);
    this.toolPos.rest = true;
  }

  /** The step has done its job: tidy its last specks, tick it off, hand over the next tool. */
  nextStep(p: RT): void {
    const st = this.step();
    if (!st) return;
    for (const point of this.rim) point.amount = 1;
    for (const face of p.dirt!) {
      if (st.goal === 'foamCover') finishCoverage(face, 'foam');
      else if (st.goal === 'wetCover') finishCoverage(face, 'water');
      else {
        for (const layer of st.goal) {
          if (st.until === undefined) clearLayer(face, layer);
          else trimLayer(face, layer, st.until);
        }
        if (st.act === 'rinse') finishCoverage(face, 'water');
      }
    }
    p.dirtVer++;
    const corner=this.g3.ok?this.g3.cleanCorner(p):{x:p.x+p.def.w*p.sc*.45,y:p.y-p.def.h*p.sc*.45};
    stepHeart(corner.x,corner.y);
    haptic(15);
    emit('spark', p.x, p.y, 10, { color: ['#fff', '#fff6c8'], speed: 160, size: 6 });
    this.drag.kind = 'none';
    this.spinRate = 0;

    this.showStepDoneUntil = this.time + .38;
    p.stepI++;
    this.beginStep(p);
  }

  /** A rubbing step: the tool dragged over the part. */
  scrub(moved: number, dx = 0, dy = 0): void {
    const p = this.focus;
    const st = this.step();
    if (!p || !p.dirt || !st || this.chosen!==st.tool || st.mode !== 'rub' || this.turningFace) return;
    const tp = this.toolPos;
    const U = view.U;
    // contact point = bristles / sponge face / cloth, a bit below the tool centre
    const cx = tp.x, cy = tp.y + 14 * U;
    if(st.act==='scrub'&&this.g3.ok)this.g3.scrubEdge(p,cx,cy,moved);
    const { x: lx, y: ly } = this.cleanPoint(p, cx, cy);
    if (!this.withinFace(p,lx,ly)) { this.lastRub = undefined; return; }
    const R = ((st.tool === 'cloth' ? 34 : 30) * U) / p.sc;
    const face = p.dirt[p.side];
    // a fast swipe moves the finger far between two touch events: stamp the tool all along
    // the way it went, or it leaves stripes of dirt between the stamps
    // (on the part itself: where the last stamp went, however the part has turned since)
    const prev = this.lastRub ?? this.cleanPoint(p, cx - dx, cy - dy);
    this.lastRub = { x: lx, y: ly };
    const ldx = lx - prev.x, ldy = ly - prev.y;
    const n = Math.max(1, Math.min(6, Math.ceil(Math.hypot(ldx, ldy) / (R * 0.45))));
    const got = { loose: 0, dust: 0, grime: 0, prints: 0, foam: 0, water: 0 };
    for (let i = 1; i <= n; i++) {
      const k = i / n - 1;
      const g = apply(face, st.act, lx + ldx * k, ly + ldy * k, ldx, ldy, moved / 10 / n, R, this.scrubR);
      for (const l of Object.keys(got) as Layer[]) got[l] += g[l];
    }
    p.dirtVer++;
    if (!moved) return;
    this.scrubPhase += moved / (17 * U);
    tp.scrub = Math.min(1, tp.scrub + moved / (15 * U));
    sfx.clean(st.act, cx / view.W);
    this.rubPx += moved / U;
    if (this.rubPx < 9) return;
    this.rubPx %= 9;
    // what comes off shows what the tool is doing
    if (st.act === 'brush' && got.dust > 0.002 && Math.random() < 0.7) {
      emit('dust', cx + (Math.random() - 0.5) * 44 * U, cy + 4 * U, 2 + Math.floor(Math.random() * 2), {
        color: ['#7c5334', '#b18453', '#5b402b'],
        speed: 64*U, size: (1.5 + Math.random() * 2) * U, life: .44,
        dir: Math.atan2(dy,dx), spread: 1.1, g: 145*U,
      });
    }
    if (st.act === 'scrub') {
      if (Math.random() < 0.45) emit('bubble', cx + (Math.random() - 0.5) * 40 * U, cy, 1, { speed: 40, size: 5 * U, life: 1.1, color: ['rgba(255,255,255,0.9)', 'rgba(210,235,255,0.9)'] });
      if (got.grime > 0.002 && Math.random() < 0.35) emit('dust', cx + (Math.random() - 0.5) * 30 * U, cy + 8 * U, 1, { color: 'rgba(130,84,36,0.7)', speed: 30, size: 3 * U, life: 0.5, g: 200 });
    }
    if ((st.act === 'wipe' || st.act === 'polish') && Math.random() < 0.35) {
      emit('spark', cx + (Math.random() - 0.5) * 50 * U, cy + (Math.random() - 0.5) * 20 * U, 1, { color: ['#ffffff', '#eaf6ff'], speed: 10, size: 6 * U, life: 0.45 });
    }
  }

  /** A spraying step: works every frame the finger holds the tool on the part. */
  sprayTick(dt: number): void {
    const p = this.focus;
    const st = this.step();
    if (!p || !p.dirt || !st || this.chosen!==st.tool) return;
    const U = view.U;
    const tp = this.toolPos;
    const cx = tp.x, cy = tp.y;
    const nx = cx + Math.cos(this.toolAim) * 30 * U, ny = cy + Math.sin(this.toolAim) * 30 * U;
    const dir = this.toolAim + Math.PI; // from the nozzle to the spot
    const { x: lx, y: ly } = this.cleanPoint(p, cx, cy);
    // A jet only wets samples inside its actual footprint on the visible rim.
    for (const pt of this.rim) {
      if (pt.amount >= 1) continue;
      const a = this.cleanAngle, t = .33 - this.cleanPitch;
      const surface = this.g3.ok ? this.g3.rimPoint(p, pt) : {
        x: p.x + pt.x * p.sc * Math.cos(a), y: p.y + pt.y * p.sc,
        facing: pt.nx*Math.sin(a)+pt.nz*Math.sin(t),
      };
      if (surface.facing < -.12) continue;
      const distance = Math.hypot(surface.x - cx, surface.y - cy);
      const reach = (st.act === 'mist' ? 44 : 37) * U;
      if (distance > reach) continue;
      pt.amount = Math.min(1, pt.amount + dt * (10 - 6 * distance / reach));
      this.rimChanged = true;
      if (pt.amount === 1 && Math.random()<.07) emit(st.act === 'foam' ? 'bubble' : 'drop', surface.x, surface.y, 2,
        {size: 3*U, color:'#c4f7ff', speed: 40*U, life: .32, g: 95*U});
    }
    const onPart = this.withinFace(p,lx,ly);
    const R = ((st.act === 'dry' || st.act === 'mist' ? 40 : st.act === 'air' ? 26 : 32) * U) / p.sc;
    const air = st.act === 'air';
    const puff = .5 + .5 * Math.sin(this.time * 19);
    let lifted = 0;
    if (air && onPart) {
      // Project the jet into the rotating face. A squeeze sweeps a fan
      // beyond the aim point, not a round eraser under the finger.
      const end = this.cleanPoint(p, cx + Math.cos(dir)*10*U, cy + Math.sin(dir)*10*U);
      const dx = end.x - lx, dy = end.y - ly;
      const stable = Math.hypot(dx,dy) < R * 1.6;
      lifted = apply(p.dirt[p.side], 'air', lx, ly, stable ? dx : Math.cos(dir)*(p.side?-1:1),
        stable ? dy : Math.sin(dir), dt*60*(.65+.7*puff), R*1.34, this.scrubR).loose;
      p.dirtVer++;
    }
    // A fixed stream per second, even on a slower phone. The actual work
    // below only depends on the time held on the part.
    const hz = st.act === 'rinse' ? 50 : st.act === 'foam' || st.act === 'mist' ? 40 : 25;
    this.sprayCount += dt * hz;
    while (this.sprayCount >= 1) {
      this.sprayCount--;
      switch (st.act) {
        case 'foam':
          if (!this.g3.ok) emit('bubble', nx, ny, 2, { dir, spread: 0.35, speed: 170 * U, size: 5 * U, life: 0.35, color: ['rgba(255,255,255,0.95)', 'rgba(255,214,230,0.9)'] });
          break;
        case 'rinse':
          if (!this.g3.ok) emit('drop', nx, ny, 3, { dir, spread: 0.18, speed: 340 * U, size: 1.7 * U, life: 0.18, color: ['#d8efff', '#9fd2ff'] });
          if (onPart && Math.random() < 0.4) emit('bubble', cx, cy, 1, { speed: 60 * U, size: 3 * U, life: 0.4, color: 'rgba(200,230,255,0.9)' });
          break;
        case 'mist':
          if (!this.g3.ok) emit('drop', nx, ny, 3, { dir, spread: 0.55, speed: 150 * U, size: 1.1 * U, life: 0.35, color: ['#e8fbff', '#bfeee8'] });
          break;
        case 'dry':
          if (onPart) emit('steam', cx + (Math.random() - 0.5) * 30 * U, cy, 1, { dir: -Math.PI / 2, spread: 0.8, speed: 40 * U, size: 9 * U, life: 0.9, color: 'rgba(255,255,255,0.55)' });
          break;
        case 'air':
          if (lifted > .002) emit('dust', cx, cy, 2 + Math.round(puff*2), {
            dir, spread: .75, speed: (230+170*puff)*U, size: (2+Math.random()*3)*U,
            life: .54, g: -45*U, color: ['#fff9e5','#d6d0c7','#b1b9c1'] });
          break;
      }
    }
    sfx.clean(st.act, cx / view.W);
    if (air) return;
    if (!onPart) {if(this.rimChanged)p.dirtVer++;return;}
    apply(p.dirt[p.side], st.act, lx, ly, 0, 0, dt * 60, R, this.scrubR);
    p.dirtVer++;
  }

  /** One reward and one return to the mat for the whole part. */
  faceDone(p: RT): void {
    if (!p.dirt) return;
    for (const face of p.dirt) clearAll(face);
    p.dirtVer++;
    haptic(20);
    emit('spark', p.x, p.y, 18, { color: ['#fff', '#c8f0ff', '#fff6c8'], speed: 200, size: 7 });
    p.shine = 0.01;
    this.chosen=null;
    this.toolPos.rest = true;
    this.drag.kind = 'none';
    p.dirt = null;
    p.polished = true;
    toast(t('spotless'), view.W / 2, p.y + (p.def.h * p.sc) / 2 + 30 * view.U, 16 * view.U);
    this.rim = [];
    const pitch = this.cleanPitch;
    const angle = this.cleanAngle;
    const end = Math.round(angle / (2 * Math.PI)) * 2 * Math.PI;
    animate(.72, k => {
      this.cleanAngle = angle + (end - angle) * k;
      this.cleanPitch = pitch * (1 - k);
      p.flipX = Math.cos(this.cleanAngle);
    }, ease.inOutSine);
    wait(.85, () => {
      p.side = 0;
      p.flipX = 1;
      this.focus = null;
      this.cleanZoom = this.cleanTarget = 1;
      tween(this.toolPos, { y: view.H + 80 }, 0.25);
      this.toSlot(p, () => this.afterJob());
    });
  }

  complete(): void {
    if (this.phase !== 'done' || this.completed) return;
    this.completed = true;
    this.stopSpin();
    sfx.stopDevice();
    cancelTag('pose');
    this.host.onComplete();
  }
}


void rgba;

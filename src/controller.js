import {
  axes, keys, home, reference, transfer, compile, createState, copy, sample, clamp, dockPose, dockName,
  jog, nearest, describe, parseProgram, pickup, pickDrop, sortAll,
} from './motion.js'

// Playback is evaluated at an absolute simulation time. Frame rate does not accumulate position error.
export class Lab {
  constructor(points=[]) {
    this.mode='auto'
    this.status='ready'
    this.kind='cycle'
    this.speed=1
    this.slot=0
    this.points=points
    this.message=''
    this.program=compile(reference())
    this.reset()
  }
  get stopped(){return this.status==='stop'}
  get auto(){return this.mode==='auto'}
  get busy(){return this.status==='running'}
  get manualReady(){return !this.auto&&!this.stopped&&!this.busy}
  get steps(){
    if(this.auto) return this.program.steps
    return this.points.map((p,i)=>describe(this.points[i-1]||home(),p))
  }
  say(text){ this.message=text;return false }
  reset() {
    this.state=createState()
    this.status='ready'
    this.active=[]
    this.elapsed=this.index=0
    this.move=null
    this.slot=0
    this.onlyStep=null
    this.message=''
    this.drive=null
  }
  stop(){
    this.status='stop'
    this.move=this.drive=null
    this.active=[]
    this.say('虚拟急停已锁定，复位后可继续练习')
  }
  setMode(next) {
    if(this.stopped || this.mode===next || !['manual','teach','auto'].includes(next)) return false
    if(next==='auto') return this.load(this.kind)
    if(this.auto || this.busy) {
      const s=this.state
      this.state=copy(s)
      for(const k of keys) this.state.pose[k]=Math.round(s.pose[k])
      this.state.grip=Number(s.pose.closed)
    }
    this.move=this.drive=null
    this.mode=next
    this.status='ready'
    this.active=[]
    this.slot=nearest(this.state).index
    return true
  }
  load(kind) {
    if(this.stopped) return false
    if(kind==='custom'&&!this.points.length) return this.say('先切到示教，记录至少一个点')
    let plan
    try { plan=compile(kind==='custom'?this.points:kind==='carry'?transfer():kind==='sort'?sortAll():reference()) }
    catch(e){ return this.say('示教路径无法执行 · '+e.message) }
    this.program=plan
    this.kind=kind
    this.mode='auto'
    this.reset()
    return true
  }
  start(single=false) {
    if(this.stopped || !this.auto) return false
    if(this.busy && !single){ this.pause();return true }
    if(this.elapsed>=this.program.duration) this.reset()
    this.onlyStep=single ? this.program.steps[this.index].end : null
    this.status='running'
    return true
  }
  pause(){
    if(!this.busy) return
    if(this.auto) this.status='paused'
    else {
      this.move=null
      this.status='ready'
      for (const k of keys) this.state.pose[k]=Math.round(this.state.pose[k])
      this.state.grip=Number(this.state.pose.closed)
    }
    this.active=[]
  }
  seek(t,play=false) {
    if(this.stopped||!this.auto) return
    this.elapsed=clamp(t,0,this.program.duration)
    const {state,index,active}=sample(this.program,this.elapsed)
    this.state=state
    this.index=index
    this.status=this.elapsed>=this.program.duration?'done':play?'running':this.elapsed>0?'paused':'ready'
    this.active=this.busy?active:[]
  }
  tick(ms) {
    if(this.busy) {
      if (this.auto) {
        const end=this.onlyStep??this.program.duration
        const t=Math.min(end,this.elapsed+ms*this.speed)
        this.seek(t,t<end)
      } else if(this.move) {
        this.move.t+=ms
        const {state,active}=sample(this.move.program,this.move.t)
        this.active=active
        this.state=state
        if(this.move.t>=this.move.program.duration) {
          this.status='ready'
          this.active=[]
          this.move=null
        }
      }
      return true
    }
    if(this.drive&&this.manualReady) {
      const { k,dir }=this.drive
      this.drive.delta+=dir*ms*(k==='R'?12:8)
      const d=Math.trunc(this.drive.delta)
      this.drive.delta-=d
      const next=this.state.pose[k]+d
      this.set(k,next)
      if(next<=axes[k].min||next>=axes[k].max) this.haltJog()
      return true
    }
    return false
  }
  set(k,value) {
    if(!this.manualReady) return false
    const err=jog(this.state,k,value)
    if(err) { this.haltJog();return this.say(err) }
    this.active=[k]
    return true
  }
  beginJog(k,dir) {
    if(!this.manualReady||this.drive) return
    this.drive={ k,dir,delta:0 }
    this.set(k,this.state.pose[k]+dir*100)
  }
  haltJog(){this.drive=null;if(this.manualReady) this.active=[]}
  go(changes) {
    if(!this.manualReady) return false
    this.haltJog()
    try {
      const pose={...this.state.pose,...changes}
      this.move={program:compile([pose],this.state),t:0}
      this.status='running'
      return true
    }catch(e){return this.say(e.message)}
  }
  fetchPart(){
    if(!this.manualReady)return false
    this.haltJog()
    try{
      this.move={program:compile(pickDrop(this.state,this.slot),this.state),t:0}
      this.status='running'
      return true
    }catch(e){return this.say(e.message)}
  }
  align(){return this.go(dockPose(this.slot,this.state.pose.R,0))}
  height(){
    const near=nearest(this.state)
    if(this.state.pose.Z < -5000) return this.go({Z:0})
    if(!near.aligned || near.index!==this.slot) return this.say('先移至所选工位上方')
    return this.go({Z:pickup})
  }
  grip(){return this.go({ closed:!this.state.pose.closed })}
  select(i) {
    if(this.stopped||i<0||i>=10||!Number.isInteger(i)) return
    if(this.auto) this.setMode('manual')
    if(!this.manualReady) return
    this.slot=i
    this.say('已选择'+dockName(i)+' · 点击“移至上方”对准')
  }
  record() {
    if(!this.manualReady)return false
    if(this.points.length>=48)return this.say('最多可记录 48 个示教点')
    this.haltJog()
    this.points.push({...this.state.pose})
    this.mode='teach'
    this.say('已记录示教点 '+this.points.length)
    return true
  }
  edit(action,i) {
    if(!this.manualReady||!this.points[i]) return false
    const list=this.points
    if(action==='remove')list.splice(i,1)
    else if(action==='discard')list.length=0
    else if(action==='replace')list[i]={...this.state.pose}
    else if(action==='earlier' && i>0)list.splice(i-1,0,list.splice(i,1)[0])
    else if(action==='later' && i<list.length-1)list.splice(i+1,0,list.splice(i,1)[0])
    else return false
    if(this.kind==='custom')this.kind='cycle'
    return true
  }
  encode(){return JSON.stringify({format:'AxisLab3D/1',points:this.points},null,2)}
  decode(text) {
    if(!this.manualReady)return false
    try{
      const pts=parseProgram(JSON.parse(text))
      compile(pts)
      this.points=pts
      this.mode='teach'
      this.kind='cycle'
      this.say('已导入 '+pts.length+' 个示教点')
      return true
    }catch(e){return this.say('导入失败 · '+(e instanceof SyntaxError?'请使用有效的 JSON 文件':e.message))}
  }
}

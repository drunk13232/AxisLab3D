// All measurements in this module belong to the virtual rig. No I/O or machine calls.
export const axes = {
  X: { id: 1, name: '横移', neg: '右移', pos: '左移', min: -16000, max: 16000, color: '#e6574c', key: 'A / D' },
  Y: { id: 2, name: '纵移', neg: '后移', pos: '前移', min: -14000, max: 14000, color: '#0b9e79', key: 'W / S' },
  Z: { id: 3, name: '升降', neg: '下降', pos: '上升', min: -7500, max: 5000, color: '#2967ed', key: 'Q / E' },
  R: { id: 6, name: '旋转', neg: '左转', pos: '右转', min: -20000, max: 20000, color: '#8954cf', key: 'J / L' },
}
export const keys = Object.keys(axes)
export const home = () => ({ X: 0, Y: 0, Z: 0, R: 0, closed: false })
export const clamp = (x, min, max) => Math.min(max, Math.max(min, x))
export const fmt = n => (Math.round(n) > 0 ? '+' : '') + Math.round(n)
export const PI = Math.PI
export const plate = { x: -110, z: 0, radius: 110, slots: 6 }
export const parts = ['#ff962b', '#1671d8', '#0aa984', '#ffb516']
export const createState = () => ({
  pose: home(), grip: 0, held: null,
  board: [0, null, 1, 2, null, 3, null, null, null, null],
})
export const copy = s => ({ pose: { ...s.pose }, grip: s.grip, held: s.held, board: s.board.slice() })
export const angle = r => r * PI / 10000
export const tip = p => ({ x: -p.X * .022, y: 250 + p.Z * .018, z: p.Y * .013 })
export const pickup = -7500
export function dock(i, r = 0) {
  if (i >= 6) return { x: 161 + 114 * ((i - 6) % 2), y: 115, z: 113 - 114 * Math.floor((i - 6) / 2) }
  const a = angle(r) + i * 2 * PI / plate.slots
  return { x: plate.x + Math.cos(a) * plate.radius, z: plate.z + Math.sin(a) * plate.radius, y: 115 }
}
export const dockName = i => (i < 6 ? '转盘 ' + (i + 1) : '料盘 ' + (i - 5)) + ' 号位'
export function dockPose(i, r = 0, Z = pickup) {
  const { x, z } = dock(i, r)
  return { X: Math.round(-x / .022), Y: Math.round(z / .013), Z, R: r }
}
export function nearest(s) {
  const p = tip(s.pose)
  let index = -1, distance = Infinity
  for (let i = 0; i < s.board.length; i++) {
    const q = dock(i, s.pose.R)
    const d = Math.hypot(p.x - q.x, p.z - q.z)
    if (d < distance) { distance = d; index = i }
  }
  return { index, distance, aligned: distance < 6, ready: distance < 6 && Math.abs(p.y - 115) <= 3 }
}
export const clearance = s => s.held === null && !s.pose.closed ? -5000 : -4200
export function checkPosition(s, pose) {
  if (pose.Z >= clearance(s)) return ''
  const near = nearest({ ...s, pose })
  if (!near.aligned) return '请先对准转盘或料盘上的工位，再继续下降'
  if (s.board[near.index] !== null && (s.held !== null || s.pose.closed)) return '工位已有工件，请先抬起夹爪并选择空位'
  return ''
}
export function setGrip(s, closed) {
  if (closed === s.pose.closed) return ''
  const near = nearest(s)
  if (closed && near.ready && s.board[near.index] !== null) {
    s.held = s.board[near.index]
    s.board[near.index] = null
  } else if (!closed && s.held !== null) {
    if (!near.ready || s.board[near.index] !== null) return '请先对准空位，下降到取放高度后再松开'
    s.board[near.index] = s.held
    s.held = null
  } else if (closed && s.pose.Z < -4200 && !near.ready && near.aligned && s.board[near.index] !== null) {
    return '请降到取放高度再夹取'
  }
  s.pose.closed = closed
  s.grip = Number(closed)
  return ''
}

// A smoothed trapezoidal profile. Short strokes use a lower peak to fit the distance.
export function profile(length) {
  const a = .25, d = .125, smooth = 25
  const span = speed => speed * (speed/a + speed/d + 2*smooth) / 2
  let v = 20
  if (length < span(v)) v = 2 * length / (smooth + Math.sqrt(smooth*smooth + 2*length*(1/a+1/d)))
  const up = v/a + smooth, down = v/d + smooth
  const flat = v ? Math.max(0, (length - span(v)) / v) : 0
  const duration = v ? up + down + flat : 0
  function ramp(t, end) {
    const j = Math.min(smooth, end / 2)
    const acc = v / (end - j)
    if (t < j) return acc * t*t*t / (6*j)
    if (t < end-j) return acc * (t*t/2 - t*j/2 + j*j/6)
    return v * (t - end/2) + acc * (end-t)**3 / (6*j)
  }
  return {
    duration,
    progress(t) {
      if (t >= duration) return 1
      if (t <= 0) return 0
      if (t < up) return ramp(t, up) / length
      if (t < up+flat) return v * (t - up/2) / length
      return 1 - ramp(duration-t, down) / length
    },
  }
}
export function reference() {
  const p = home()
  return keys.flatMap(k => [1, -1].map(sign => {
    p[k] = sign * (k === 'X' || k === 'Y' ? 10000 : 5000)
    return { ...p }
  }))
}
export function transfer() {
  const pick = dockPose(0), drop = dockPose(6), above = { ...drop, Z: 0 }
  return [
    { ...pick, closed: false }, { ...pick, closed: true }, { ...home(), closed: true },
    { ...above, closed: true }, { ...drop, closed: true }, { ...drop, closed: false },
    { ...above, closed: false }, home(), { ...home(), R: 10000 },
  ]
}
// A complete transfer is made of explicit high, low and grip poses. A selected
// socket always refers to its local index on the dial, even after R rotates.
export function pickDrop(state,index) {
  const carrying=state.held!==null, occupied=state.board[index]!==null
  if(!carrying&&!occupied) throw new Error('此处没有工件，请选择有色工位')
  if(carrying&&occupied) throw new Error('此处已有工件，请选择空位放下')
  const low=dockPose(index,state.pose.R), high={...low,Z:0}
  return [
    { ...high,closed:carrying }, { ...low,closed:carrying },
    { ...low,closed:!carrying }, { ...high,closed:!carrying },
  ]
}
export function sortAll() {
  const points=[], state=createState()
  for (let i=0;i<4;i++) {
    const src=state.board.indexOf(i)
    for (const slot of [src,6+i]) {
      const poses=pickDrop(state,slot)
      Object.assign(state,compile(poses,state).steps.at(-1).after)
      points.push(...poses)
    }
  }
  return points.concat(home())
}
export function validPose(p) {
  return p && keys.every(k => Number.isInteger(p[k]) && p[k] >= axes[k].min && p[k] <= axes[k].max)
    && typeof p.closed === 'boolean'
}
export function parseProgram(data) {
  if (data?.format !== 'AxisLab3D/1' || !Array.isArray(data.points) || !data.points.length ||
      data.points.length > 48 || !data.points.every(validPose)) throw new Error('需要 1 至 48 个有效示教点，请检查文件和脉冲范围')
  return data.points.map(({ X, Y, Z, R, closed }) => ({ X, Y, Z, R, closed }))
}
const lateral = (p, t) => ['X','Y','R'].some(k => p[k] !== t[k])
export const changes = (p, t) => keys.filter(k => Math.abs(t[k] - p[k]) > .001)
export function describe(p, t) {
  const list = changes(p, t)
  if (!list.length) return { key: '', name: t.closed !== p.closed ? (t.closed ? '夹取' : '松开') : '保持', value: '夹爪' }
  if (list.length === 1) {
    const k = list[0]
    return { key: k, name: axes[k][t[k] > p[k] ? 'pos' : 'neg'], value: fmt(t[k]) }
  }
  return { key: '', name: '联动', value: list.join('') }
}
// Compile to snapshots, so seeking, replay and stepping always reconstruct the same stock state.
export function compile(points, initial = createState()) {
  const s = copy(initial), steps = []
  let duration = 0
  for (const target of points) {
    const before = copy(s), parts = []
    if (!validPose(target)) throw new Error('目标位置超过虚拟行程')
    function move(to) {
      const distance = Math.max(...keys.map(k => Math.abs(to[k] - s.pose[k])))
      if (!distance) return
      const err = checkPosition(s, to)
      if (err) throw new Error(err)
      const path = profile(distance)
      parts.push({ start: duration, duration: path.duration, from: copy(s), to: { ...to }, path })
      duration += path.duration
      for (const k of keys) s.pose[k] = to[k]
    }
    const safe = clearance(s)
    if (lateral(s.pose, target) && Math.min(s.pose.Z, target.Z) < safe) {
      const lift = Math.max(s.pose.Z, target.Z, 0)
      move({ ...s.pose, Z: lift })
      move({ ...target, Z: lift })
    }
    move(target)
    if (s.pose.closed !== target.closed) {
      const from = copy(s)
      const err = setGrip(s, target.closed)
      if (err) throw new Error(err)
      parts.push({ from, start: duration, duration: 280, jaw: true })
      duration += 280
    }
    const start = parts[0]?.start ?? duration
    duration += 100
    steps.push({ before, after: copy(s), parts, start, end: duration, ...describe(before.pose, target) })
  }
  return { steps, duration, initial: copy(initial) }
}
export function sample(program, t) {
  const index = program.steps.findIndex(step => t < step.end)
  if (index < 0) return { state: copy(program.steps.at(-1)?.after ?? program.initial), index: program.steps.length, active: [] }
  const step = program.steps[index]
  const part = step.parts.find(p => t < p.start + p.duration)
  if (!part) return { state: copy(step.after), index, active: [] }
  const state = copy(part.from)
  const elapsed = Math.max(0, t - part.start)
  if (part.jaw) {
    const u = elapsed / part.duration
    state.grip += (1 - 2 * state.grip) * (u*u*(3-2*u))
    return { state, index, active: ['grip'] }
  }
  const u = part.path.progress(elapsed), active = changes(state.pose, part.to)
  for (const k of active) state.pose[k] += (part.to[k] - state.pose[k]) * u
  return { state, index, active }
}
export function jog(s, k, value) {
  if (!keys.includes(k) || !Number.isFinite(value)) return '无效输入'
  if (k !== 'Z' && s.pose.Z < clearance(s)) return '夹爪过低，请先抬高 Z 轴'
  const next = { ...s.pose, [k]: clamp(Math.round(value), axes[k].min, axes[k].max) }
  const err = checkPosition(s, next)
  if (!err) s.pose = next
  return err
}

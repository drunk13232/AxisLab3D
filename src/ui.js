import { keys, axes, fmt, parts, dockName } from './motion.js'
import { icons, icon } from './icons.js'
export const $=selector=>document.querySelector(selector)
export const $$=selector=>[...document.querySelectorAll(selector)]
export const id=name=>document.getElementById(name)
export const number=n=>String(n).padStart(2,'0')
export const pressed=(el,on)=> el.setAttribute('aria-pressed',String(on))
export function setup() {
  document.body.dataset.mode='auto'
  id('pins').innerHTML=keys.map(k=>'<button class="pin" data-pin="'+k+'" style="--axis:'+axes[k].color+'" title="手动控制 '+k+' 轴"><i></i><span><b>'+k+'</b>'+axes[k].name+'</span></button>').join('')
  $('.compass').innerHTML=keys.slice(0,3).map(k=>'<g class="dir-'+k+'" fill="'+axes[k].color+'"><line x1="44" y1="44" stroke="'+axes[k].color+'" stroke-width="2.4" stroke-linecap="round"/><circle r="4"/><text text-anchor="middle">'+k+'</text></g>').join('')+'<circle cx="44" cy="44" r="4" fill="#637288"/>'
  id('axisList').innerHTML=keys.map(k=>{
    const a=axes[k], pct=-a.min*100/(a.max-a.min)
    return '<div id="meter'+k+'" class="meter" style="--axis:'+a.color+';--center:'+pct+'%">'+
      '<div class="meterline"><span class="axis">'+k+'</span><strong>'+a.name+'</strong><small>0'+a.id+'</small><output for="range'+k+'">0</output>'+
      '<input class="numeric" id="position'+k+'" type="number" step="1" aria-label="'+k+' 轴脉冲" min="'+a.min+'" max="'+a.max+'" value="0"></div>'+
      '<div class="jog"><button data-jog="'+k+'-" title="'+a.neg+'" aria-label="'+k+' '+a.neg+'">'+icon('minus',15)+'</button>'+
      '<div class="track" style="--pct:'+pct+'%"><i></i><b></b><input id="range'+k+'" aria-label="'+k+' 轴位置" type="range" min="'+a.min+'" max="'+a.max+'" value="0" step="1"></div>'+
      '<button data-jog="'+k+'+" title="'+a.pos+'" aria-label="'+k+' '+a.pos+'">'+icon('plus',15)+'</button></div></div>'
  }).join('')
  icons()
}
export function showMeters(s,active){
  for (const k of keys) {
    const el=id('meter'+k), a=axes[k], n=Math.round(s.pose[k]), out=el.querySelector('output')
    el.classList.toggle('live',active.includes(k))
    const numeric=id('position'+k)
    if(document.activeElement!==numeric && numeric.value!==String(n)) numeric.value=n
    if (out.textContent===fmt(n) && id('range'+k).valueAsNumber===n) continue
    out.textContent=fmt(n)
    const v=(n-a.min)*100/(a.max-a.min), start=-a.min*100/(a.max-a.min)
    const track=el.querySelector('.track')
    track.style.setProperty('--pct',v+'%')
    const fill=track.querySelector('i')
    fill.style.left=Math.min(start,v)+'%'
    fill.style.width=Math.abs(v-start)+'%'
    id('range'+k).value=n
  }
}
export function stockMarkup(s){
  return s.board.map((part,i)=>
    (i===0||i===6?'<span class="bank">'+(i===0?'转盘':'料盘')+'</span>':'')+
    '<button class="dock" data-dock="'+i+'" aria-label="'+dockName(i)+'" title="'+dockName(i)+(part===null?' 空位':' 工件 '+(part+1))+'">'+
      '<i style="--piece:'+(parts[part]||'transparent')+'"></i>'+(i<6?i+1:i-5)+'</button>'
  ).join('')
}
export function stepMarkup(data,teach) {
  return data.map(({key:k,name,value},i)=>{
    const c=axes[k]?.color || '#4069a0'
    return '<button class="segment" data-index="'+i+'" style="--axis:'+c+'" title="'+(teach?'编辑示教点':'预览动作')+' '+(i+1)+'">'+
      '<span><i>'+(k||number(i+1))+'</i>'+name+'</span><b>'+value+'</b></button>'
  }).join('')
}

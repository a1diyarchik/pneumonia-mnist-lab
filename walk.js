// Recreate the notebook filters for samples without a saved preprocessing panel.
function blur3(a){
 const reflect=x=>x<0?1:x>27?26:x,weights=[70,116,70]
 return a.map((_,k)=>{
   const x=k%28,y=k/28|0
   let sum=0
   for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++)
     sum+=weights[i+1]*weights[j+1]*a[28*reflect(y+i)+reflect(x+j)]
   return Math.round(sum/65536)
 })
}
function localContrast(a){
 const lut=Array.from({length:16},(_,t)=>{
   const hist=Array(256).fill(0)
   for(let i=0;i<49;i++)hist[((a[(7*(t>>2)+(i/7|0))*28+7*(t%4)+i%7]))]++
   // floor(clipLimit * tile area / bins), with a minimum of one
   let residual=0,cdf=0
   for(let i=0;i<256;i++)if(hist[i]>1){residual+=hist[i]-1;hist[i]=1}
   if(residual)for(let j=0;j<residual;j++) hist[j*Math.floor(256/residual)]++
   return hist.map(n=>Math.round((cdf+=n)*255/49))
 })
 const clamp=x=>Math.min(3,Math.max(0,x))
 return a.map((n,i)=>{
   const x=i%28/7-.5,y=(i/28|0)/7-.5,u=Math.floor(x),v=Math.floor(y),dx=x-u,dy=y-v
   const mix=r=>(1-dx)*lut[clamp(r)*4+clamp(u)][n]+dx*lut[clamp(r)*4+clamp(u+1)][n]
   return Math.round((1-dy)*mix(v)+dy*mix(v+1))
 })
}
function prepareExamples(d){
 const saved=d.prep
 d.prep=d.scans.flatMap((a,i)=>i%6?[a,localContrast(a),blur3(a)]:saved.slice(i/2,i/2+3))
}
const base=()=>3*(cls*6+idx)
const preview=p=>data.prep[base()+p]
const contrast=a=>{let m=a.reduce((s,n)=>s+n,0)/a.length;return Math.sqrt(a.reduce((s,n)=>s+(n-m)**2,0)/a.length)}
let visual=true,scene=0,wipe=50,comparison=0
const scenes=['Original','CLAHE','Gaussian','Histogram','HOG','LBP','Results']
const heads=['One X-ray, three views','CLAHE · Local contrast','Gaussian · Smoothing','Histogram · Brightness','HOG · Edge directions','LBP · Local texture','Compare test performance']
const notes=[
'Choose a chest X-ray. Both filters start from the same original, and your selection stays with you.',
'Drag the divider to see how local contrast changes. The filter works on a 4 × 4 grid of tiles with a clip limit of 2.',
'Move the divider across an edge to see how a 3 × 3 Gaussian filter (σ = 1) smooths the original image.',
'Each bar counts pixels in one of 16 brightness ranges, from dark on the left to bright on the right. All plots share one scale.',
'Each square covers 7 × 7 pixels. Longer lines show stronger brightness gradients in that direction. The final vector has 324 values.',
'Each pixel is compared with eight neighbors. Shading shows the pattern code. Four regions each contribute ten values.',
'The pictures show the selected training example. Scores summarize all 624 test images for each choice of filter.'
]
function switchMode(on){
 if(on===visual)return
 if(!on)step=[0,1,1,2,2,2,4][scene]
 if(on&&scene>=3&&scene<=5)feat=scene-3
 visual=on;render();window.scrollTo(0,0)
}
function showScene(i){
 scene=Math.min(6,Math.max(0,i));wipe=50
 if(scene===1||scene===2)prep=scene
 if(scene>=3&&scene<=5)feat=scene-3
 render();window.scrollTo(0,0)
}
function walkthroughNext(){if(scene===6){switchMode(false);return}showScene(scene+1)}
function selectCompare(n){comparison=n;render()}
function updateWipe(n){
 wipe=+n
 $('.curtain').style.setProperty('--pct',wipe+'%')
}
function sampleInfo(){return classes[cls]+' · Sample 0'+(idx+1)}
function imgTag(p){return pic('p'+(base()+p),sampleInfo()+' · '+preps[p])}
function trace(p,feature,large=false){
 let canvas='<canvas width="392" height="392" data-map="'+p+'" role="img" aria-label="'+preps[p]+' '+scenes[scene]+'"></canvas>'
 if(!feature)return imgTag(p)
 return '<div class="derived '+(large?'expanded':'')+'">'+imgTag(p)+canvas+'</div>'
}
function magnify(p){
 const feature=scene>=3&&scene<=5
 modal(sampleInfo()+' · '+preps[p]+(feature?' · '+scenes[scene]:''),'<div class="zoom-view">'+trace(p,feature,true)+'</div>')
 draw();paintMaps()
}
function panel(p){
 let feature=scene>=3&&scene<=5,extra=''
 if(!scene)extra='<div class="below"><span>'+['Unfiltered','Local contrast','Smoothing'][p]+'</span><b>σ '+contrast(preview(p)).toFixed(1)+'</b></div>'
 if(scene===6){
 const r=selected(p),m=values(r)
 extra='<div class="scores">'+stat(m[0].toFixed(3),'Test F1')+stat(pct(m[1]),'Recall')+stat(pct(m[2]),'Specificity')+'</div>'
 }
 return '<div class="variant"><button class="frame" aria-label="Enlarge '+preps[p]+'" onclick="magnify('+p+')">'+trace(p,feature)+'<span class="zoomIcon">'+icon('expand',16)+'</span></button><h3>'+preps[p]+'</h3>'+extra+'</div>'
}
function filterView(){
 const p=scene,b=preview(p),a=preview(0),delta=b.map((v,i)=>Math.abs(v-a[i])),d=Math.max(...delta)
 const image=comparison===0?'<div class="curtain" style="--pct:'+wipe+'%">'+imgTag(0)+imgTag(p)+'<span class="handle"><b>↔</b></span><small>Original</small><small>'+preps[p]+'</small><input aria-label="Before and after" type="range" min="0" max="100" value="'+wipe+'" oninput="updateWipe(this.value)"></div>':comparison===1?'<div class="side">'+panel(0)+panel(p)+'</div>':'<div class="side">'+panel(0)+'<div class="variant"><canvas id="delta" width="392" height="392" role="img" aria-label="Pixel differences"></canvas><h3>Absolute change</h3></div></div>'
 return '<div class="compareArea">'+image+'<section class="explain"><h2>'+['Compare the two views','Side by side','Where did pixels change?'][comparison]+'</h2>'+tab(['Slider','Side by side','Difference'],comparison,'selectCompare')+'<p>'+(comparison===2?'Black means no change. White marks the largest absolute change in this example ('+d+' grayscale levels).':p===1?'Look at the darker lung regions and their boundaries. CLAHE redistributes brightness within each tile.':'Compare the ribs and the central bright region. Gaussian smoothing averages neighboring pixels with more weight near the center.')+'</p><div class="stats">'+stat(contrast(a).toFixed(1),'Original contrast')+stat(contrast(b).toFixed(1),preps[p]+' contrast')+'</div><small>Contrast is the standard deviation of pixel intensities in this image.</small></section></div>'
}
function paintMaps(){
 if(!visual)return
 const delta=$('#delta')
 if(delta){
 let diff=preview(scene).map((v,i)=>Math.abs(v-preview(0)[i])),max=Math.max(1,...diff),c=delta.getContext('2d')
 diff.forEach((n,i)=>{c.fillStyle='hsl(0 0% '+100*n/max+'%)';c.fillRect(i%28*14,(i/28|0)*14,14,14)})
 }
 const maxHist=Math.max(...preps.map((_,p)=>{const bins=Array(16).fill(0);preview(p).forEach(n=>bins[n>>4]++);return Math.max(...bins)}))
 document.querySelectorAll('[data-map]').forEach(canvas=>featureMap(canvas,preview(+canvas.dataset.map),maxHist))
}

function walkRender(){
 const bar=$('nav')
 bar.innerHTML=scenes.map((name,i)=>(i?'<i class="'+(i<=scene?'done':'')+'"></i>':'')+'<button class="'+(scene===i?'on':scene>i?'past':'')+'" '+(scene===i?'aria-current="step"':'')+' onclick="showScene('+i+')"><b>'+(i<scene?icon('check',16):i+1)+'</b>'+name+'</button>').join('')
 centerNav()
 $('#intro').innerHTML='<h1>'+heads[scene]+'</h1><p>'+notes[scene]+'</p>'
 const controls='<div class="samplebar">'+tab(classes,cls,'setClass')+thumbs()+'<small>Sample 0'+(idx+1)+' / 06 · 28 × 28 px</small></div>'
 const options=scene===6?'<div class="result-choice">'+tab(features,feat,'setFeat')+tab(models,model,'setModel')+'</div>':''
 const gridView='<div class="variants">'+preps.map((_,i)=>panel(i)).join('')+'</div>'
 const attribution=idx?'Filters reconstructed from the notebook image using the same settings.':'Original and filtered views from the Kaggle notebook.'
 $('#stage').innerHTML='<article class="walk">'+controls+options+((scene===1||scene===2)?filterView():gridView)+'<div class="footnote">'+(scene===0?'σ measures contrast in this sample. ':scene>=3&&scene<=5?'Feature previews use approximate pixels from the saved figure. ':'')+attribution+'</div></article>'
 $('footer').innerHTML='<button onclick="showScene(scene-1)" '+(scene?'':'disabled')+'>Previous</button><div class="shortcut"><kbd>←</kbd><kbd>→</kbd> Navigate steps</div><button class="blue" onclick="walkthroughNext()">'+(scene===6?'See test details':'Next · '+scenes[scene+1])+'</button>'
 draw();paintMaps()
}
function centerNav(){let bar=$('nav'),active=$('nav .on');bar.scrollLeft+=active.getBoundingClientRect().left-bar.getBoundingClientRect().left+(active.offsetWidth-bar.clientWidth)/2}


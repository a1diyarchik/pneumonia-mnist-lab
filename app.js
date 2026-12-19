const $=s=>document.querySelector(s), num=n=>n.toLocaleString("en-US")
const icons={
code:'m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18',
present:'M3 4h18v13H3ZM9 21h6m-3-4v4m-2-13 5 3-5 3Z',
exit:'M3 9h6V3M15 3v6h6M3 15h6v6m6 0v-6h6',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.1',
expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
grid:'M3 3h18v18H3ZM9 3v18m6-18v18M3 9h18M3 15h18',
close:'m6 6 12 12M6 18 18 6',check:'m5 12 4 4L19 6',
scan:'M3 8V5q0-2 2-2h3m8 0h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3M2 12h20M8 7v10m8-10v10',
pie:'M10 3a9 9 0 1 0 11 11H10ZM14 2v8h8a9 9 0 0 0-8-8Z',
copy:'M8 8h12v13H8ZM4 16V3h12'}
const icon=(id,w=19)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+icons[id]+'"/></svg>'
const steps=['Dataset','Preprocessing','Features','Training','Evaluation','Errors','Experiments']
const titles=['Dataset overview','Image preprocessing','Feature extraction','Model training','Model evaluation','Error analysis','Additional experiments']
const intros=['Explore 28 × 28 chest X-rays and the class distribution in PneumoniaMNIST.','Compare the same X-ray before and after contrast enhancement or smoothing.','See how each method represents an X-ray as a vector of numbers.','Compare the settings chosen on the validation set for each classifier.','Compare all 18 configurations on the same 624 test images.','Inspect the cases that the highest-scoring main configuration got wrong.','Explore the follow-up tests and the uncertainty behind the reported scores.']
const preps=['Original','CLAHE','Gaussian'],features=['Histogram','HOG','LBP'],models=['SVM','k-NN'],classes=['Normal','Pneumonia']
const splits=[['Training',388,3494],['Validation',135,389],['Test',234,390]]
let data,step=0,cls=0,idx=0,split=0,grid=false,prep=2,feat=1,model=0,err=0,eidx=0,exp=0,metric=0,zoom=false,focusMode=false
const tab=(vals,active,fn)=>'<div class="options">'+vals.map((x,i)=>'<button aria-pressed="'+(active===i)+'" class="'+(active===i?'active':'')+'" onclick="'+fn+'('+i+')">'+x+'</button>').join('')+'</div>'
const title=(name,id)=>'<h2 class="cardtitle">'+(id?icon(id,21):'')+name+'</h2>'
const stat=(n,l)=>'<div><small>'+l+'</small><strong>'+n+'</strong></div>'
const pic=(key,label='X-ray')=>'<canvas width="392" height="392" data-img="'+key+'" role="img" aria-label="'+label+'"></canvas>'
const scan=(key,name,big=false)=>`<div class="scan">${pic(key,name)}<span class="stamp">${name}</span><span class="stamp bot">28 × 28 px</span><div class="float">${big?'':'<button aria-label="Enlarge image" title="Enlarge" onclick="enlarge()">'+icon('expand',17)+'</button>'}<button class="${grid?'active':''}" aria-label="Pixel grid" aria-pressed="${grid}" title="Toggle pixel grid" onclick="toggleGrid()">${icon('grid',17)}</button></div></div>`
function thumbs(error=false){
 let n=error?(err?6:5):6,cur=error?eidx:idx
 return '<div class="thumbs '+(n==5?'five':'')+'">'+Array.from({length:n},(_,i)=>`<button aria-label="Sample ${i+1}" aria-pressed="${i===cur}" class="${i===cur?'active':''}" onclick="${error?'eidx':'idx'}=${i};render()">${pic(error?'e'+(err*5+i):'s'+(cls*6+i))}</button>`).join('')+'</div>'
}
function setClass(i){cls=i;idx=0;render()}
function setSplit(i){split=i;render()}
function dataset(){
 const [,n,p]=split?splits[split-1]:['All',757,4273],t=n+p,a=100*p/t
 return `<article><div class="row">${title('X-ray viewer','scan')}${tab(classes,cls,'setClass')}</div>
 ${scan('s'+(cls*6+idx),'SAMPLE 0'+(idx+1)+' / 06')}${thumbs()}</article>
 <article class="distribution"><div class="row">${title('Class distribution','pie')}<div class="choice">${select('Dataset split',['All splits','Training','Validation','Test'],split,'setSplit',false)}</div></div>
 <div class="donutArea"><div class="donut" style="background:conic-gradient(var(--blue) 0 ${a-.24}%,white ${a-.24}% ${a+.24}%,var(--mint) ${a+.24}% 99.55%,white 99.55%)"><div><b>${num(t)}</b><small>Total images</small></div></div>
 <div class="legend">${[p,n].map((v,i)=>`<div><div class="key"><i class="dot ${i?'mint':''}"></i>${classes[1-i]}</div><strong>${num(v)}<small>${(100*v/t).toFixed(1)}%</small></strong></div>`).join('')}</div></div>
 <div class="split"><h3>Dataset splits</h3>${splits.map(([l,n,p],i)=>`<div class="row"><span class="${split===i+1?'accent':''}">${l}</span><b>${num(n+p)} <small>${(100*p/(n+p)).toFixed(1)}% pneumonia</small></b></div><div class="bar" title="${num(p)} pneumonia, ${num(n)} normal"><span style="width:${100*p/(p+n)}%"></span><span></span></div>`).join('')}</div></article>`
}
function select(label,vals,i,fn,show=true){return `<label>${show?label:''}<select aria-label="${label}" onchange="${fn}(+this.value)">${vals.map((v,j)=>`<option value="${j}" ${i===j?'selected':''}>${v}</option>`).join('')}</select></label>`}
function setPrep(i){prep=i;render()}
function setFeat(i){feat=i;render()}
function setModel(i){model=i;render()}
function setMetric(i){metric=i;render()}
function setError(i){err=i;eidx=0;render()}
function setExp(i){exp=i;render()}
function draw(){
 document.querySelectorAll('canvas[data-img]').forEach(el=>{
 let key=el.dataset.img,i=+key.slice(1),src=key[0],raw=src==='s'?data.scans[i]:src==='e'?data.errors[i]:data.prep[i],ctx=el.getContext('2d')
 let pixel=grid&&el.closest('.scan'),side=el.width
 const mini=document.createElement('canvas');mini.width=mini.height=28;const c=mini.getContext('2d')
 raw.forEach((v,k)=>{c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(k%28,k/28|0,1,1)})
 ctx.imageSmoothingEnabled=!pixel;ctx.drawImage(mini,0,0,side,side)
 if(pixel){ctx.fillStyle='#89ddff77';for(let x=0;x<side;x+=14){ctx.fillRect(x,0,1,side);ctx.fillRect(0,x,side,1)}}
 })
}
function toggleGrid(){grid=!grid;document.querySelectorAll('[aria-label="Pixel grid"]').forEach(b=>{b.classList.toggle('active',grid);b.setAttribute('aria-pressed',grid)});draw()}
function pair(k,l){return '<figure>'+pic(k,l)+'<figcaption>'+l+'</figcaption></figure>'}
function preprocessing(){
 let v=[35.38,53.83,32.96][prep],d=(v/35.38-1)*100
 return `<article class="stack"><div class="row">${title('Training sample','scan')}${tab(classes,cls,'setClass')}</div><div class="pair">${pair('p'+base(),'Original')}${pair('p'+(base()+prep),preps[prep])}</div>
 <div class="caption"><span>${sampleInfo()} · ${idx?"Reconstructed filters":"Notebook figure"}</span><button aria-label="Enlarge comparison" onclick="enlarge()">${icon('expand',16)}</button></div>
 <div class="info">The notebook applies each filter separately to the original image. Both classes use the same settings.</div></article>
 <article class="stack"><div class="row"><h2>Image filter</h2>${tab(preps,prep,'setPrep')}</div>
 <p>${['Keep the original grayscale values as a baseline for the other filters.','CLAHE increases local contrast using a 4 × 4 tile grid and a clip limit of 2.0.','A 3 × 3 Gaussian kernel with σ = 1.0 smooths local intensity changes.'][prep]}</p>
 <h3>Average contrast by filter</h3><div>${preps.map((name,j)=>`<div class="row" style="margin:0 0 6px"><small>${name}</small><b>${[35.38,53.83,32.96][j]}</b></div><div class="bar" style="margin-bottom:13px"><span style="width:${[35.38,53.83,32.96][j]/60*100}%;background:${j===prep?'var(--blue)':'#b3c6e7'}"></span></div>`).join('')}</div>
 <div class="stats">${stat([147.03,146.84,147.21][prep],'Mean intensity')}${stat((d>0?'+':'')+d.toFixed(1)+'%','Contrast vs. original')}</div>
 <small>Contrast is the mean per-image standard deviation across 3,882 training images.</small></article>`
}
function extraction(){
 let a=data.prep[base()+prep],bin=Array(16).fill(0);a.forEach(v=>bin[v>>4]++)
 return `<article class="stack"><div class="row">${title('Feature preview','scan')}${tab(classes,cls,'setClass')}</div>
 <div class="pair">${pair('p'+(base()+prep),preps[prep])}<figure><canvas id="map" width="392" height="392" role="img" aria-label="Feature visualization"></canvas><figcaption>${['Intensity distribution','Edge directions','Local patterns'][feat]}</figcaption></figure></div>
 <div class="choice">${select('Preprocessing',preps,prep,'setPrep')}</div><small>Illustrative view computed from the selected training sample in the notebook figure. Pixel values are approximate.</small></article>
 <article class="stack"><div class="row"><h2>Descriptor</h2>${tab(features,feat,'setFeat')}</div>
 <h3>${['Intensity histogram','Histogram of Oriented Gradients','Local Binary Patterns'][feat]}</h3><p>${['Count pixels in each brightness range and divide by the total. Spatial position is lost.','Measure local brightness gradients and group their directions into nine bins in each 7 × 7 cell. Longer strokes indicate stronger gradients.','Compare each pixel with eight neighbors at radius 1. Count uniform texture patterns in each quarter of the image.'][feat]}</p>
 <div class="stats">${stat('784','Input pixels')}${stat([16,324,40][feat],'Features per image')}</div>
 <p>${['16 bins span grayscale values from 0 to 255.','Nine overlapping blocks each contain four cells. 9 blocks × 4 cells × 9 bins = 324 values.','4 regions × 10 histogram bins = 40 values.'][feat]}</p><div class="info">The team fitted StandardScaler on training features and applied the same transformation to validation and test images.</div></article>`
}
function featureMap(canvas=$('#map'),a=preview(prep),peak){
 const c=canvas.getContext('2d'),v=(x,y)=>a[28*y+x]||0
 c.fillStyle='#0b1428';c.fillRect(0,0,392,392)
 if(!feat){let b=Array(16).fill(0);a.forEach(n=>b[n>>4]++);b.forEach((n,i)=>{let h=300*n/(peak||Math.max(...b));c.fillStyle='#79baff';c.fillRect(20+i*22,342-h,18,h)});c.font='21px Arial';c.fillStyle='white';c.fillText('0',20,374);c.fillText('255',336,374);return}
 if(feat===2){for(let y=0;y<28;y++)for(let x=0;x<28;x++){
 let bits=Array.from({length:8},(_,j)=>{let t=j*Math.PI/4,X=x+Math.cos(t),Y=y-Math.sin(t),i=Math.floor(X),k=Math.floor(Y),r=X-i,s=Y-k
 const get=(x,y)=>x>=0&&x<28&&y>=0&&y<28?v(x,y):0
 return +((get(i,k)*(1-r)+get(i+1,k)*r)*(1-s)+(get(i,k+1)*(1-r)+get(i+1,k+1)*r)*s>=v(x,y)-1e-6)})
 let n=bits.filter((b,i)=>b!==bits[(i+1)%8]).length>2?9:bits.reduce((t,b)=>t+b)
 c.fillStyle='hsl(206 62% '+(8+n*9)+'%)';c.fillRect(14*x,14*y,14,14)}
 c.fillStyle='white';c.fillRect(195,0,2,392);c.fillRect(0,195,392,2);return}
 let bins=Array.from({length:16},()=>Array(9).fill(0))
 for(let y=0;y<28;y++)for(let x=0;x<28;x++){let dx=x&&x<27?v(x+1,y)-v(x-1,y):0,dy=y&&y<27?v(x,y+1)-v(x,y-1):0
 bins[4*Math.floor(y/7)+Math.floor(x/7)][Math.floor(((Math.atan2(dy,dx)*180/Math.PI+180)%180)/20)]+=Math.hypot(dx,dy)}
 let max=Math.max(...bins.flat());bins.forEach((b,i)=>{let x=i%4*98+49,y=(i>>2)*98+49;c.strokeStyle='#283859';c.lineWidth=1;c.strokeRect(x-49,y-49,98,98);b.forEach((n,j)=>{let t=(j+.5)*Math.PI/9,len=42*Math.sqrt(n/max),dx=len*Math.cos(t),dy=len*Math.sin(t);c.beginPath();c.moveTo(x-dx,y-dy);c.lineTo(x+dx,y+dy);c.strokeStyle='rgba(123,219,255,'+(.25+.75*n/max)+')';c.lineWidth=4;c.stroke()})})
}

function selected(p=prep,f=feat,m=model){return data.rows.find(r=>r.p===preps[p]&&r.f===features[f]&&r.m===models[m])}
function values({fp,fn}){const tp=390-fn,tn=234-fp;return [2*tp/(2*tp+fp+fn),tp/(tp+fn),tn/234,(tp+tn)/624,tp/(tp+fp)]}
const metrics=['F1-score','Recall','Specificity','Accuracy','Precision'],pct=n=>(n*100).toFixed(1)+'%'
function table(cols,rows){return '<table><thead><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
function train(){
 let r=selected()
 return `<article class="stack"><h2>Training setup</h2><div class="choice">${select('Filter',preps,prep,'setPrep')}${select('Feature',features,feat,'setFeat')}</div>
 ${tab(['SVM','k-NN'],model,'setModel')}
 <p>${model?'k-NN takes a majority vote among the closest training examples. We tested seven neighborhood sizes with no class weighting.':'The support vector machine uses an RBF kernel and balanced class weights. We tested 16 combinations of C and gamma.'}</p>
 ${model?table(['Parameter','Values tested'],[['Neighbors','1, 3, 5, 7, 11, 15, 21']]):table(['Parameter','Values tested'],[['C','0.1, 1, 10, 100'],['Gamma','scale, 0.1, 0.01, 0.001']])}
 <div class="info">We trained each candidate on 3,882 images and chose the settings with the highest pneumonia F1 on 524 validation images.</div></article>
 <article class="stack"><h2>Validation results</h2><p>${r.p} · ${r.f} · ${r.m}</p>
 <div class="stats">${Object.entries(r.params).map(([k,v])=>stat(v,({n_neighbors:'Neighbors',C:'C',gamma:'Gamma'})[k])).join('')}${stat(r.val.toFixed(3),'Validation F1')}</div>
 <h3>Classifier comparison</h3><div>${models.map((m,i)=>`<div class="row" style="margin:10px 0"><span>${m}</span><b>${selected(prep,feat,i).val.toFixed(3)}</b></div><div class="bar"><span style="width:${100*selected(prep,feat,i).val}%;background:${i===model?'var(--blue)':'#b3c6e7'}"></span></div>`).join('')}</div>
 <small>These scores come from saved notebook runs. Your choices carry over to the test results.</small></article>`
}
function choose(p,f){prep=p;feat=f;render()}
function best(){model=0;choose(2,1)}
function evaluation(){
 const r=selected(),v=values(r)
 return `<article class="stack"><div class="row"><h2>Test scores</h2>${tab(models,model,'setModel')}</div>
 <div class="choice">${select('Compare by',metrics,metric,'setMetric')}</div>
 ${table(['Filter',...features],preps.map((l,p)=>[l,...features.map((name,f)=>`<button class="${p===prep&&f===feat?'active':''}" aria-label="${l}, ${name} ${values(selected(p,f))[metric].toFixed(3)}" onclick="choose(${p},${f})">${values(selected(p,f))[metric].toFixed(3)}</button>`)]))}
 <small>Select a score to inspect its predictions. All values use the same test split.</small>
 <button onclick="best()">Show highest F1 across 18 runs</button></article>
 <article class="stack"><h2>${r.p} + ${r.f} + ${r.m}</h2>
 <div class="metrics">${v.slice(0,4).map((n,i)=>`<div><small>${metrics[i]}</small><b>${pct(n)}</b></div>`).join('')}</div>
 <div class="row"><h3>Confusion matrix</h3><small>Precision ${pct(v[4])}</small></div>
 <div class="matrix"><span></span><span>Pred. normal</span><span>Pred. pneumonia</span><span>Actual normal</span><div class="cell"><b>${234-r.fp}</b>True negative</div><div class="cell bad"><b>${r.fp}</b>False positive</div><span>Actual pneumonia</span><div class="cell bad"><b>${r.fn}</b>False negative</div><div class="cell"><b>${390-r.fn}</b>True positive</div></div>
 <small>F1 combines precision and recall. Predicting pneumonia for every image gives a baseline F1 of 0.769.</small></article>`
}
function errors(){
 return `<article><div class="row">${title('Test examples','scan')}${tab(['Missed cases','False alarms'],err,'setError')}</div>${scan('e'+(err*5+eidx),'EXAMPLE 0'+(eidx+1)+' / 0'+(err?6:5))}${thumbs(true)}</article>
 <article class="stack"><h2>Gaussian + HOG + SVM</h2><p>The notebook saved error examples for this configuration, which had the highest test F1 among the 18 main runs.</p>
 <div class="stats">${stat(err?'Normal':'Pneumonia','Dataset label')}${stat(err?'Pneumonia':'Normal','Prediction')}</div>
 <div><h3>${err?'101 false positives':'5 false negatives'}</h3><p class="block">${err?'The model classified 101 of the 234 normal X-rays as pneumonia. This gallery shows the first six false alarms.':'The model missed 5 of the 390 pneumonia images. The gallery shows all five missed cases.'}</p></div>
 <div class="info">Recall reached 98.7%, while specificity was 56.8%. The model detected most pneumonia images but frequently flagged normal images.</div></article>`
}
function experiments(){
 const parts=[
 ['Training set balance','Gaussian + HOG + k-NN, selected by validation F1. The balanced run used 388 images from each class and one random seed.',table(['Metric','Full','Balanced'],[['False positives',100,23],['False negatives',14,78],['Recall','96.4%','80.0%'],['Specificity','57.3%','90.2%']]),'What changed?','Balancing prevented 77 false alarms but led to 64 more missed pneumonia cases.','The training subset came from a single random draw. Repeating this comparison with several seeds would show how stable the result is.'],
 ['Raw pixels vs. HOG','The raw-pixel model used all 784 intensities from each image. The team added these runs after reviewing the main results.',table(['Best observed model','Test F1'],[['Original + raw pixels + LogReg','0.895'],['Gaussian + HOG + SVM','0.879']]),'How certain is the difference?','The F1 difference was +0.016. Its 95% paired bootstrap interval included zero (−0.000 to +0.033).','These models were selected after viewing test results. An independent test set would help confirm whether the advantage holds.'],
 ['Paired bootstrap','We resampled the same test indices for both models 2,000 times. All three comparisons use original images.',table(['Comparison','Δ F1','95% interval'],[['HOG vs. LBP, SVM','+0.055','+0.034 to +0.077'],['HOG vs. hist., SVM','+0.021','−0.007 to +0.049'],['SVM vs. k-NN, HOG','+0.005','−0.009 to +0.019']]),'Interpreting the intervals','Only the comparison between HOG and LBP excludes zero here. HOG performed better in that comparison.','An interval that includes zero leaves the direction of the difference uncertain. It does not establish that two models perform equally.'],
 ['Validation checks','The team checked image duplicates, trained on shuffled labels and recomputed the metrics from confusion matrices.',table(['Check','Result'],[['Test overlap with training or validation','0'],['Validation images also in training','8'],['Extra copies in training','17'],['Mean F1 across five label shuffles','0.759'],['Recomputed metrics','Match']]),'What we learned','Gaussian + HOG + SVM reached 0.879 F1, with 101 false alarms. Increasing contrast with CLAHE did not consistently improve the scores.','The checks found no identical images across the train and test sets. The remaining train–validation overlap and low resolution limit what we can conclude.']
 ][exp]
 return `<article class="wide">${tab(['Class balance','Raw pixels','Bootstrap','Checks'],exp,'setExp')}</article><article class="stack"><h2>${parts[0]}</h2><p>${parts[1]}</p>${parts[2]}</article><article class="stack"><h2>${parts[3]}</h2><p>${parts[4]}</p><div class="info">${parts[5]}</div><small>Exploratory analysis · PneumoniaMNIST test set</small></article>`
}
function render(){
 document.body.classList.toggle('visual',visual)
 document.querySelectorAll('#modes button').forEach((b,i)=>{const on=i===+!visual;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)})
 if(!data)return
 if(visual)return walkRender()
 $('nav').innerHTML=steps.map((s,i)=>(i?'<i class="'+(i<=step?'done':'')+'"></i>':'')+`<button class="${step===i?'on':step>i?'past':''}" ${step===i?'aria-current="step"':''} onclick="go(${i})"><b>${i<step?icon('check',16):i+1}</b>${s}</button>`).join('')
 centerNav()
 $('#intro').innerHTML='<h1>'+titles[step]+'</h1><p>'+intros[step]+'</p>'
 $('#stage').innerHTML=[dataset,preprocessing,extraction,train,evaluation,errors,experiments][step]()
 $('footer').innerHTML=`<button onclick="go(step-1)" ${step?'':'disabled'}>Previous</button><div class="shortcut"><kbd>←</kbd><kbd>→</kbd> Navigate steps</div><button class="blue" onclick="advance()">${step!==6?'Next step':exp<3?'Next analysis':'Start again'}</button>`
 draw();if(step===2)featureMap()
}
function go(i){step=Math.min(6,Math.max(0,i));render();window.scrollTo(0,0)}
function advance(){if(step<6)go(step+1);else if(exp<3){setExp(exp+1);window.scrollTo(0,0)}else{exp=idx=cls=split=err=eidx=metric=model=0;prep=2;feat=1;grid=false;go(0)}}
const dialog=$('dialog')
function modal(t,b){$('#modal').innerHTML=`<div class="modtop"><h2>${t}</h2><button class="plain" aria-label="Close" onclick="dialog.close()">${icon('close')}</button></div>${b}`;dialog.showModal();dialog.scrollTop=0}
function enlarge(){
 const isErr=step===5
 modal(step===1?'Preprocessing comparison':isErr?['False negative','False positive'][err]:classes[cls]+' · Training sample', '<div class="modalbody">'+(step===1?'<div class="pair">'+pair('p'+base(),'Original')+pair('p'+(base()+prep),preps[prep])+'</div>':scan(isErr?'e'+(5*err+eidx):'s'+(6*cls+idx),'28 × 28',true))+'</div>');draw()
}
function source(){
 const cells=visual?[[4,3,2],[4],[4],[5],[5],[5],[7,6,8]][scene]:[[3,2],[4],[5,6],[6],[6,7,8],[9],[[13],[10,14],[10],[14]][exp]][step]
 const names={2:'Load splits',3:'Explore dataset',4:'Preprocessing',5:'Feature extraction',6:'Training and metrics',7:'Rank results',8:'Plot results',9:'Error analysis',10:'Bootstrap and raw pixels',13:'Class balance',14:'Reproducibility checks'}
 modal((visual?scenes[scene]:steps[step])+' · Notebook code',`<div class="row codebar"><div class="choice">${select('Code cell',cells.map(i=>names[i]),0,'changeCell',false)}</div><button id="copy">${icon('copy',16)} Copy</button></div><pre><code></code></pre>`)
 window.changeCell=j=>{$('pre code').innerHTML=data.code[cells[j]];$('pre').scrollTop=0;$('#copy').textContent='Copy'}
 changeCell(0)
 $('#copy').onclick=async function(){try{await navigator.clipboard.writeText($('pre code').innerText);this.textContent='Copied'}catch{let r=document.createRange();r.selectNodeContents($('pre code'));getSelection().removeAllRanges();getSelection().addRange(r);this.textContent='Selected'}}
}
$('#about').innerHTML=icon('info',21)
$('#about').onclick=()=>modal('About this project',`<div class="modalbody"><h2>Comparing Image Features for Pneumonia Classification with SVM and k-NN</h2><p>Alisher Adlet, Adilet Naurzalin and Aldiyar Nassyrov<br>SDU University · Medical Image Processing</p><p>This walkthrough uses saved figures, Python cells and results from notebook_final_fixed.ipynb. The viewer displays training examples from the notebook. Model scores describe the entire test set.</p><p>The first sample in each class uses all three notebook views. The other filters and all feature previews use approximate pixel values sampled from rendered figures. CLAHE and Gaussian are independent transformations. The site does not train a model or diagnose individual images.</p><a class="button" target="_blank" rel="noopener" href="https://www.kaggle.com/code/rizasdu/notebooka796231509">Open Kaggle notebook</a></div>`)
$('#source').innerHTML=icon('code')+'<span>View code</span>';$('#source').setAttribute('aria-label','View code');$('#source').onclick=source
function presentUI(){let b=$('#present');b.innerHTML=icon(focusMode?'exit':'present')+'<span>'+(focusMode?'Exit':'Present')+'</span>';b.setAttribute('aria-label',focusMode?'Exit presentation':'Present');document.body.classList.toggle('focusMode',focusMode)}
$('#present').onclick=async()=>{focusMode=!focusMode;presentUI();try{if(focusMode)await document.documentElement.requestFullscreen();else if(document.fullscreenElement)await document.exitFullscreen()}catch{}}
document.onfullscreenchange=()=>{focusMode=!!document.fullscreenElement;presentUI()}
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
document.addEventListener('keydown',e=>{
 if(dialog.open||e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||!data||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='Escape'&&focusMode){focusMode=false;presentUI()}
 if(visual){
   if(e.key==='ArrowRight'&&scene<6){e.preventDefault();showScene(scene+1)}
   if(e.key==='ArrowLeft'&&scene>0){e.preventDefault();showScene(scene-1)}
   return
 }
 if(e.key==='ArrowRight'){e.preventDefault();if(step<6||exp<3)advance()}
 if(e.key==='ArrowLeft'){e.preventDefault();if(step===6&&exp>0)setExp(exp-1);else go(step-1)}
})
presentUI()
fetch('data.json').then(r=>r.json()).then(d=>{prepareExamples(d);data=d;render()}).catch(e=>{$('#intro').innerHTML='<h2>Unable to load notebook results</h2><button onclick="location.reload()">Try again</button>';console.error(e)})


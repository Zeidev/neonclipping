// Optional local image-model review, separate from fast transcript/activity picking.
(()=>{
 const panel=document.createElement('details');panel.className='panel';panel.innerHTML='<summary><b>Görsel inceleme</b> · gerçek sahne karelerine bak</summary><p class="muted">Yerel bir görsel model, örneklenen üç kareyi tanımlar. Bu daha yavaştır ve belirsiz olabilir; tam bir oyun olayını veya viral bir sonucu doğrulamaz.</p><p id="vision-model">Yerel görsel model denetleniyor…</p><label class="check"><input type="checkbox" id="vision-auto"> Otomatik klipler seçilirken görsel incelemeyi kullan (daha yavaş)</label><button id="vision-review">Seçili sahneyi incele</button><p id="vision-note" role="status"></p><div id="vision-results"></div>';
 $('source').closest('section').after(panel);
 const note=text=>$('vision-note').textContent=text;
 const originalRequest=window.request;
 window.request=function(path,body){if(path==='/make'&&body)body={...body,vision_review:$('vision-auto').checked};return originalRequest(path,body);};
 request('/vision/status').then(result=>{$('vision-model').textContent=result.model?'Yerel görsel model: '+result.model:'Uyumlu bir yerel Gemma4 görsel modeli gerekiyor. Hiçbir model otomatik indirilmez.';$('vision-review').disabled=!result.model;$('vision-auto').disabled=!result.model;}).catch(error=>note(error.message));
 $('vision-review').onclick=async()=>{
  const button=$('vision-review');button.disabled=true;
  try{await requireSource();const sourceId=id,range=signature();note('Üç sahne karesi yerel olarak okunuyor…');$('vision-results').replaceChildren();const {job}=await request('/vision/review',{id:sourceId,start:Number($('start').value),end:Number($('end').value)});
   for(;;){const state=await request('/status/'+job);if(state.status==='error')throw Error(state.error);if(state.status==='done'){if(id!==sourceId||signature()!==range)throw Error('Seçili sahne değişti; tekrar incele.');appendVisualReview($('vision-results'),state.review);note('Üç kare incelendi'+(state.review.cached?' · kayıtlı inceleme yeniden kullanıldı':' '+state.review.seconds+' saniyede')+'. Gözlemleri karelerle karşılaştır.');break;}note(state.message||'Kareler yerel olarak okunuyor…');await sleep(1000);}
  }catch(error){note(error.message);}finally{button.disabled=false;}
 };
})();

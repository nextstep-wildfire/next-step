  const $=i=>document.getElementById(i);
  const host=()=>{ const h=window.opener||window.parent; return (h&&h!==window&&h.nsState)?h:null; };
  const call=f=>{ const h=host(); if(!h){ $('notes').textContent='Lost the deck window. Close this window, click the deck, and press P again.'; return; } h[f](); setTimeout(draw,50); };
  const draw=()=>{ const h=host(); if(!h)return; const m=h.nsState();
    $('here').textContent=m.here; $('pos').textContent='Slide '+(m.cur+1)+' of '+m.total+(m.max?'  ·  click '+m.step+' of '+m.max:'');
    $('notes').textContent=m.notes; $('next').textContent='Next: '+m.next; };
  $('prev').onclick=()=>call('nsPrev'); $('nx').onclick=()=>call('nsNext');
  addEventListener('keydown',e=>{ if(['ArrowRight',' ','Enter','PageDown'].includes(e.key)){e.preventDefault();call('nsNext');} else if(['ArrowLeft','Backspace','PageUp'].includes(e.key)){e.preventDefault();call('nsPrev');} });
  setInterval(draw,250); draw();

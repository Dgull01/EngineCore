// The links go straight to the real screen, even with JavaScript disabled.
// Only request a different capture when a visitor focuses or points at a link.
(() => {
  const panel=document.querySelector('.visit-show');
  if(!panel)return;
  const preview=panel.querySelector('.visit-photo');
  const links=panel.querySelectorAll('.visit-list a');
  let ticket=0;
  const point=event=>{
    const item=event.currentTarget;
    const seq=++ticket;
    if(item.classList.contains('is-preview'))return;
    const title=item.querySelector('strong').textContent;
    const photo=new Image(1260,844);
    photo.alt=item.dataset.alt;
    photo.onload=()=>{
      if(seq!==ticket)return;
      links.forEach(a=>a.classList.toggle('is-preview',a===item));
      preview.querySelector('img').replaceWith(photo);
      preview.querySelector('b').textContent=title;
      preview.querySelectorAll('a').forEach(link=>link.href=item.href);
      preview.querySelector('a').setAttribute('aria-label','Open '+title);
    };
    photo.src='/showcase/media/visit-'+item.dataset.screen+'.webp';
  };
  for (const item of links){
    item.addEventListener('focus',point);
    item.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')point(e)});
  }
})();

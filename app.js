const filters=[...document.querySelectorAll('[data-filter]')];
function filterWorks(category){filters.forEach(b=>{const on=b.dataset.filter===category;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});document.querySelectorAll('.work').forEach(card=>{card.hidden=category!=='all'&&card.dataset.category!==category;});}
filters.forEach(b=>b.addEventListener('click',()=>filterWorks(b.dataset.filter)));
document.querySelectorAll('[data-jump-filter]').forEach(a=>a.addEventListener('click',()=>filterWorks(a.dataset.jumpFilter)));
const viewer=document.querySelector('#viewer'),image=viewer.querySelector('img'),caption=viewer.querySelector('p');
document.querySelectorAll('.work').forEach(b=>b.addEventListener('click',()=>{image.src=b.dataset.src;image.alt=b.querySelector('img').alt;caption.textContent=b.dataset.title;viewer.showModal();document.body.style.overflow='hidden';}));
viewer.querySelector('.close').addEventListener('click',()=>viewer.close());
viewer.addEventListener('click',e=>{if(e.target===viewer){const r=viewer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close();}});
viewer.addEventListener('close',()=>{document.body.style.overflow='';});

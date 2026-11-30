import * as T from './vendor/three.module.min.js';
import {createRoof} from './model.js';

const stage=document.querySelector('#stage');
try { initializeScene(); } catch (error) {
  console.warn('Используется статический вид кровли.', error.message);
}

function studioEnvironment(renderer) {
  // An HDR studio rig with broad softboxes, a side strip and a warm rim.
  const scene=new T.Scene();
  scene.background=new T.Color(.14,.14,.14);
  function softbox(position,size,intensity,tint){
    const material=new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(intensity),side:T.DoubleSide});
    const mesh=new T.Mesh(new T.PlaneGeometry(...size),material);
    mesh.position.set(...position);
    mesh.lookAt(0,0,0);
    scene.add(mesh);
  }
  softbox([-2,6,3],[9,3.2],4.5,0xffffff);
  softbox([1,2,-5],[9,1.9],5,0xd8e7ff);
  softbox([5,0,1],[1.3,5],3.3,0xffe5cd);
  softbox([-5,.5,1],[2,6],2.6,0xffffff);
  const generator=new T.PMREMGenerator(renderer);
  const environment=generator.fromScene(scene,.024,.1,30);
  generator.dispose();
  scene.traverse(obj=>{obj.geometry?.dispose();obj.material?.dispose();});
  return environment;
}

function initializeScene(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.setClearColor(0x080808,1);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;
  stage.prepend(renderer.domElement);
  // Keep the live canvas above the poster.
  renderer.domElement.style.zIndex='1';
  const scene=new T.Scene();
  const env=studioEnvironment(renderer);
  scene.environment=env.texture;
  const model=createRoof();
  scene.add(model.roof);
  const sun=new T.DirectionalLight(0xffe3c4,2.0);
  sun.position.set(-4,6,3);
  const fill=new T.DirectionalLight(0xdce8ff,1.1);
  fill.position.set(3,3,-5);
  scene.add(sun,fill,new T.HemisphereLight(0xfff1de,0x4c443d,1.05));
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,100);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let progress=0, target=0, yaw=0, frameId=0, width=1, height=1, visible=true;
  const layers=[model.frame,model.deck,model.skin];
  const annotations = [
    {el: document.querySelector('.callout-seam'), part:model.skin, pos:new T.Vector3(1.59,.91,.78), side:1},
    {el: document.querySelector('.callout-frame'), part:model.frame, pos:new T.Vector3(-1.74,-.30,1.58), side:-1}
  ];
  function placeAnnotations(){
    for(const {el,part,pos,side} of annotations){
      const pt=pos.clone().add(part.position).project(camera);
      const x=(pt.x+1)*width/2, y=(1-pt.y)*height/2;
      const lineWidth=width<660?28:55;
      const rise=width<660?38:44;
      const labelX=T.MathUtils.clamp(x+side*lineWidth,4,width-el.offsetWidth-4);
      const labelY=T.MathUtils.clamp(y-side*rise,8,height-32);
      el.style.left=labelX+'px'; el.style.top=labelY+'px';
      const tipX=side>0?0:el.offsetWidth;
      const tipY=side>0?el.offsetHeight:0;
      const dx=x-labelX-tipX, dy=y-labelY-tipY;
      const leader=el.querySelector('i');
      leader.style.left=tipX+'px';leader.style.top=tipY+'px';
      leader.style.width=Math.hypot(dx,dy)+'px';
      leader.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
      el.style.visibility=Math.abs(yaw % (Math.PI*2))>.20?'hidden':'visible';
    }
  }
  function draw(){
    frameId=0;
    if(!visible || document.hidden)return;
    progress+= (target-progress)*(motion.matches?1:.19);
    if(Math.abs(target-progress)<.001)progress=target;
    const separation=T.MathUtils.smoothstep(progress,.24,.96);
    model.skin.position.y=.98*separation;
    model.deck.position.y=-.05*separation;
    model.frame.position.y=-.78*separation;
    const angle=(width<660?.83:.59)+progress*.48+yaw;
    const elevation=.36+.11*progress;
    const direction=new T.Vector3(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation));
    camera.position.copy(direction).multiplyScalar(16);
    camera.lookAt(0,0,0);
    camera.updateMatrixWorld();
    const extent=new T.Box2();
    for(let i=0;i<layers.length;i++){
      for(const vertex of model.bounds[i]){
        const p=vertex.clone().add(layers[i].position).applyMatrix4(camera.matrixWorldInverse);
        extent.expandByPoint(new T.Vector2(p.x,p.y));
      }
    }
    const aspect=width/height;
    const viewW=Math.max((extent.max.x-extent.min.x)/(width<660?.98:.88),(extent.max.y-extent.min.y)*aspect/.97);
    const viewH=viewW/aspect;
    const center=extent.getCenter(new T.Vector2());
    camera.left=center.x-viewW/2; camera.right=center.x+viewW/2;
    camera.top=center.y+viewH/2; camera.bottom=center.y-viewH/2;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    placeAnnotations();
    document.body.classList.add('live');
    if(progress!==target)queue();
  }
  function queue(){if(!frameId && visible && !document.hidden)frameId=requestAnimationFrame(draw);}
  const resize=new ResizeObserver(()=>{
    width=Math.max(1,stage.clientWidth); height=Math.max(1,stage.clientHeight);
    renderer.setSize(width,height,false);
    queue();
  });
  resize.observe(stage);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)queue();}).observe(stage);
  document.addEventListener('visibilitychange',queue);
  window.addEventListener('roof-view',e=>{target=e.detail;queue();});
  target=Number(stage.dataset.progress||0);
  let pointer=null,startX=0,startYaw=0;
  stage.addEventListener('pointerdown',event=>{
    if(pointer!==null||event.button!==0)return;
    pointer=event.pointerId; startX=event.clientX; startYaw=yaw;
    stage.setPointerCapture(pointer);
  });
  stage.addEventListener('pointermove',event=>{
    if(pointer!==event.pointerId)return;
    yaw=startYaw+(event.clientX-startX)*.007;
    queue();
  });
  function release(e){if(e.pointerId===pointer)pointer=null;}
  stage.addEventListener('pointerup',release);
  stage.addEventListener('pointercancel',release);
  stage.tabIndex=0;
  stage.setAttribute('aria-label','Трёхмерная модель крыши. Для поворота используйте клавиши влево и вправо или потяните в сторону.');
  stage.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();yaw+=event.key==='ArrowLeft'?-.15:.15;queue();
  });
  renderer.domElement.addEventListener('webglcontextlost',e=>{
    e.preventDefault();visible=false;document.body.classList.remove('live');
  });
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    visible=true;queue();
  });
}

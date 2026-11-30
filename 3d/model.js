import * as T from './vendor/three.module.min.js';

// A standing-seam sample with separate sheet metal, deck and timber assemblies.
export function createRoof() {
  const roof = new T.Group();
  const frame = new T.Group(), deck = new T.Group(), skin = new T.Group();
  roof.add(frame, deck, skin);
  const timber = woodMaterial();
  const metal = new T.MeshStandardMaterial({ color: 0x646970, metalness: .9, roughness: .32 });
  const folded = new T.MeshStandardMaterial({ color: 0x7b8087, metalness: .86, roughness: .28 });
  brushedFinish(metal);
  brushedFinish(folded);
  const underlay = new T.MeshStandardMaterial({ color: 0x383a3b, roughness: .88 });
  const plywood = new T.MeshStandardMaterial({ color: 0xb88f66, roughness: .8 });
  const darkPly = new T.MeshStandardMaterial({ color: 0x7a5b42, roughness: .75 });
  const steel = new T.MeshStandardMaterial({ color: 0x717478, metalness: .82, roughness: .33 });
  const fastener = new T.MeshStandardMaterial({ color: 0xa3a2a0, metalness: .88, roughness: .25 });
  const length = 5.65, run = 1.83, rise = 1.22;
  const pitch = Math.atan2(rise, run), slopeLength = Math.hypot(run, rise);
  const panelCount = 9, width = length / panelCount;
  const bounds = [];
  function box(group, w, h, d, x, y, z, mat) {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    part.position.set(x, y, z);
    group.add(part);
    return part;
  }
  function slopeGroup(parent, side, lift) {
    const group = new T.Group();
    group.position.y = rise + lift;
    group.rotation.x = pitch * side;
    group.scale.z = side;
    parent.add(group);
    return group;
  }
  function profile(points, depth, mat, bevel = .003) {
    const shape = new T.Shape(points.map(([x,y]) => new T.Vector2(x,y)));
    return new T.Mesh(new T.ExtrudeGeometry(shape, {
      depth, bevelEnabled: Boolean(bevel), bevelSize: bevel, bevelThickness: bevel,
      bevelSegments: 2, steps: 1, curveSegments: 1
    }), mat);
  }
  function woodBeam(parent, start, end, width, depth) {
    const a = new T.Vector3(...start), b = new T.Vector3(...end);
    const direction = b.clone().sub(a);
    // Map the long grain to the member's long axis.
    const beam = box(parent, direction.length(), width, depth, 0, 0, 0, timber);
    beam.quaternion.setFromUnitVectors(new T.Vector3(1,0,0), direction.normalize());
    beam.position.copy(a).lerp(b, .5);
    return beam;
  }
  for (const side of [-1,1]) {
    const sheets = slopeGroup(skin, side, .16);
    const backing = slopeGroup(deck, side, .045);
    // Individual bent pans have a turned-up seam with a folded cap.
    const w = width;
    const pan = profile([
      [0,.014],[.014,.087],[.017,.099],[.035,.101],[.041,.094],[.038,.079],
      [.031,.079],[.030,.087],[.025,.087],[.027,.012],[.040,.003],
      [w*.27,.003],[w*.28,.009],[w*.30,.009],[w*.31,.003],
      [w*.63,.003],[w*.64,.009],[w*.66,.009],[w*.67,.003],[w-.022,.003],
      [w-.012,.012],[w-.01,.056],[w-.003,.056],[w-.003,-.005],[0,-.005]
    ], slopeLength+.08, metal);
    for (let i=0;i<panelCount;i++) {
      const sheet = pan.clone();
      sheet.position.x = -length/2+i*width;
      sheets.add(sheet);
    }
    // Folded verge flashings at the two cut edges.
    for (const x of [-length/2,length/2]) {
      box(sheets,.055,.075,slopeLength+.08,x,.015,(slopeLength+.08)/2,folded);
    }
    box(sheets,length+.025,.079,.025,0,-.025,slopeLength+.075,folded);
    box(backing,length-.025,.036,slopeLength+.045,0,.012,(slopeLength+.045)/2,underlay);
    for (let i=0;i<5;i++) {
      box(backing,length-.04,.018,slopeLength+.025,0,-.016-i*.017,(slopeLength+.025)/2,i%2?darkPly:plywood);
    }
    for (const x of [-2.65,-1.77,-.885,0,.885,1.77,2.65]) {
      woodBeam(frame,[x, rise-.18,0],[x,-.21,side*(run+.03)],.19,.14);
    }
    woodBeam(frame,[-2.78,-.31,side*(run-.13)],[2.78,-.31,side*(run-.13)],.17,.19);
  }
  // Continuous folded ridge cap.
  const ridge = profile([[-.16,-.073],[0,.034],[.16,-.073],[.16,-.086],[0,.020],[-.16,-.086]],length+.10,folded);
  ridge.rotation.y=Math.PI/2;
  ridge.position.set(-length/2-.05,rise+.265,0);
  skin.add(ridge);
  // Open king-post trusses with steel connector plates.
  const boltGeometry=new T.CylinderGeometry(.022,.022,.015,6);
  for (const x of [-2.65,-1.77,-.885,0,.885,1.77,2.65]) {
    woodBeam(frame,[x,-.37,-run+.08],[x,-.37,run-.08],.15,.14);
    woodBeam(frame,[x,-.31,0],[x,rise-.19,0],.105,.105);
    for (const side of [-1,1]) {
      woodBeam(frame,[x,-.28,side*.10],[x,.39,side*.81],.095,.095);
    }
    if (Math.abs(x)>2.6) {
      const outward=Math.sign(x);
      for (const [z,y] of [[0,-.28],[0,rise-.27],[-1.56,-.26],[1.56,-.26]]) {
        box(frame,.018,.15,.24,x+outward*.085,y,z,steel);
        for (const offset of [-.073,.073]) {
          const bolt=new T.Mesh(boltGeometry,fastener);
          bolt.rotation.z=Math.PI/2;
          bolt.position.set(x+outward*.101,y,z+offset);
          frame.add(bolt);
        }
      }
    }
  }
  for(const group of [frame,deck,skin]){
    const box3=new T.Box3().setFromObject(group);
    const points=[];
    for(const x of [box3.min.x,box3.max.x])
      for(const y of [box3.min.y,box3.max.y])
        for(const z of [box3.min.z,box3.max.z]) points.push(new T.Vector3(x,y,z));
    bounds.push(points);
  }
  return { roof, frame, deck, skin, bounds };
}

// The long studio reflection varies across each broad pan. Fine anisotropic
// milling marks stay fixed to the metal as the camera turns around it.
function brushedFinish(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 samplePosition;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>',
      'samplePosition = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#include <project_vertex>');
    shader.fragmentShader = 'varying vec3 samplePosition;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float along = samplePosition.x + 0.65 * samplePosition.z;
      float wash = 0.45 + 0.55 * cos(along * 1.15 + samplePosition.z * .5);
      float strip = exp(-pow((along + 1.4) * 1.35, 2.0));
      float grain = fract(sin(dot(floor(samplePosition.xz * vec2(230.0, 58.0)), vec2(12.989,78.23))) * 43758.54);
      outgoingLight *= (0.24 + 0.65 * wash + 0.40 * strip) * (0.97 + 0.04 * grain);
      outgoingLight *= mix(vec3(0.83,0.91,1.0), vec3(1.04,0.98,0.90), strip);
      #include <opaque_fragment>`);
  };
}

function woodMaterial() {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=128;
  const ctx=canvas.getContext('2d');
  const pixels=ctx.createImageData(canvas.width,canvas.height);
  let seed=9217;
  const noise=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  const grain=Array.from({length:128},()=>noise());
  for(let y=0;y<128;y++){
    for(let x=0;x<512;x++){
      const wave=3*Math.sin(x*.011+y*.043)+2*Math.cos(x*.021-y*.04);
      const row=(Math.round(y+wave)+128)%128;
      const strip=grain[row]*17 + Math.sin((y+wave)*.51)*7 + noise()*6;
      const i=(y*512+x)*4;
      pixels.data.set([112+strip,75+strip*.8,44+strip*.6,255],i);
    }
  }
  ctx.putImageData(pixels,0,0);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map:tex,roughness:.78,metalness:0});
}

/* Orthographic bouquet. Units correspond to the wrapping paper's 1024 × 1536 frame. */
function startGarden(T) {
  const surface = find('#flowers canvas')
  const wrapper = find('#flowers img')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new T.WebGLRenderer({canvas:surface,alpha:true,antialias:true})
  renderer.setSize(864,1152,false)
  const world = new T.Scene()
  const camera = new T.OrthographicCamera(-256,1280,256,-1792,1,5000)
  camera.position.z = 2200
  world.add(new T.HemisphereLight(0xfff3e9,0xfab59a,1.33))
  for(const [x,y,z,power] of [[-600,900,440,2.1],[310,600,-550,1.2],[-200,300,950,1.05]]){
    const sun = new T.DirectionalLight(0xffe2bd,power)
    sun.position.set(x,y,z)
    world.add(sun)
  }
  const pi = Math.PI
  let seed=127
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const clamp=x=>Math.max(0,Math.min(1,x))
  const smooth=x=>clamp(x)**2*(3-2*clamp(x))
  const attr=a=>new T.Float32BufferAttribute(a,3)
  const foliage=new T.Group()
  foliage.position.set(512,-905,-200)
  world.add(foliage)
  const green = new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const blooms=[]
  const layout=[
    [535,110,1.02,0],[286,155,.96,1],[788,175,.97,2],
    [139,302,.87,0],[431,288,1,2],[660,310,.94,0],
    [897,400,.9,1],[258,405,.93,3],[531,456,1.06,1],
    [769,487,.92,3],[128,527,.92,2],[356,580,1.04,0],
    [843,624,.91,1],[614,640,1.04,3]
  ]
  const palette=[
    ['#af3645','#ffab9c','#fff2ce'],['#550524','#d7204a','#ffa790'],
    ['#5e061f','#b80d37','#ff8a80'],['#a51d42','#ff7884','#ffe4c3']
  ]
  function grid(indices,id,n) {
    indices.push(id,id+1,id+n+1,id+1,id+n+2,id+n+1)
  }
  function geometry(p,c,idx) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',attr(p))
    g.setAttribute('color',attr(c))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  // Folded lance-shaped leaves with a raised midrib and curved tips.
  for(let k=0;k<46;k++){
    const p=[],c=[],idx=[]
    const tip=(rand()-.5)*1030, length=250+rand()*(645-Math.abs(tip)*.42)
    const curve=(rand()-.5)*320, depth=rand()*155, width=25+rand()*51
    for(let i=0;i<=24;i++){
      const s=i/24
      for(let j=0;j<=8;j++){
        const u=j/4-1, w=width*Math.pow(Math.sin(pi*s),.73)
        p.push(tip*s+curve*s*(1-s)+u*w,length*s-u*w*tip/700,depth+Math.abs(u)*w*.52+30*Math.sin(s*pi))
        const col=new T.Color('#132709').lerp(new T.Color('#a4b64f'),(.14+.58*s)*(.6+.35*u+.3*(j===4)))
        c.push(...col.toArray())
        if(i<24&&j<8)grid(idx,i*9+j,8)
      }
    }
    foliage.add(new T.Mesh(geometry(p,c,idx),green))
  }
  const stalk=new T.MeshLambertMaterial({color:0x728032})
  const bead=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial({color:0xffecc4}),480)
  const dummy=new T.Object3D()
  for(let i=0;i<480;i++){
    const angle=Math.floor(i/16)*2.4
    const r=220+Math.floor(i/16)%6*46
    dummy.position.set(Math.cos(angle)*r+rand()*65-33,460+Math.sin(angle)*r*.64+rand()*80,165)
    dummy.scale.setScalar(2+rand()*6)
    dummy.updateMatrix()
    bead.setMatrixAt(i,dummy.matrix)
  }
  foliage.add(bead)
  layout.forEach(([x,y,size,tone],i)=>{
    const curve=new T.QuadraticBezierCurve3(new T.Vector3(),new T.Vector3((x-512)*.55,275,50),new T.Vector3(x-512,905-y,125))
    foliage.add(new T.Mesh(new T.TubeGeometry(curve,14,10,7,false),stalk))
    const bud=new T.Group()
    bud.position.set(x,-y-86*size,i*48)
    bud.rotation.order='ZXY'
    bud.rotation.set(.26+rand()*.28,rand()*pi,(512-x)*.0011+rand()*.2-.1,'ZXY')
    world.add(bud)
    const p=[],opening=[],colors=[],idx=[],drift=[]
    const [deep,light,edge]=palette[tone].map(v=>new T.Color(v))
    const rows=26,cols=24
    for(let k=0;k<6;k++){
      const outer=k%2===0, turn=pi*k/3+rand()*.14, height=(outer?184:198)*(rand()*.09+.95)
      const flare=rand()*.25+.85, offset=p.length/3
      for(let a=0;a<=rows;a++){
        const s=a/rows
        for(let b=0;b<=cols;b++){
          const u=2*b/cols-1
          const angle=turn+u*(1.23-.28*s**5)+.09*s
          const vein=Math.sin(35*u+3*s+k)
          const rim=s**5*(3*vein+2*Math.sin(57*u)+4*Math.sin(7*u+k))
          const radius=(outer?87:77)*Math.sin(s*2.73+.04)**.53*(1-.095*u*u)+rim*.36
          const h=height*s-48*u*u*s**3+rim
          const spread=flare*(outer?60:34)*s**3
          p.push(radius*Math.cos(angle),h,radius*Math.sin(angle))
          opening.push((radius+spread)*Math.cos(angle),h-spread*.42,(radius+spread)*Math.sin(angle))
          const col=deep.clone().lerp(light,clamp(s*.95+.07*vein+.09*Math.sin(u*7+k)+.08*(outer?1:0)))
          col.lerp(edge,clamp(s**8*(.75+.23*vein)+Math.abs(u)**12*.29))
          colors.push(...col.toArray())
          drift.push((rand()-.5)*880,rand()*500+140,rand())
          if(a<rows&&b<cols)grid(idx,offset+a*(cols+1)+b,cols)
        }
      }
    }
    const geo=geometry(p,colors,idx)
    geo.morphAttributes.position=[attr(opening)]
    const opened=geometry(opening,colors,idx)
    geo.morphAttributes.normal=[opened.attributes.normal]
    const flower=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,transparent:true}))
    const dust=new T.BufferGeometry()
    dust.setAttribute('position',attr(p))
    dust.setAttribute('color',attr(colors))
    dust.setAttribute('drift',attr(drift))
    const points=new T.Points(dust,new T.ShaderMaterial({
      transparent:true,depthWrite:false,vertexColors:true,uniforms:{phase:{value:0}},
      vertexShader:`
        attribute vec3 drift;
        uniform float phase;
        varying vec4 tint;
        void main(){
          float t=smoothstep(0.,1.,(phase-drift.z*.45)*1.82);
          vec4 pos=modelViewMatrix*vec4(position,1.);
          pos.xy+=drift.xy*(1.-t)+vec2(85.*sin(t*6.28+drift.z*4.),0.)*sin(t*3.14);
          gl_Position=projectionMatrix*pos;
          gl_PointSize=2.+t*2.;
          tint=vec4(color,smoothstep(0.,.25,t)*(1.-smoothstep(.88,1.17,phase)));
        }`,
      fragmentShader:`varying vec4 tint;
        void main(){
          gl_FragColor=tint;
          #include <colorspace_fragment>
        }`
    }))
    bud.add(flower,points)
    blooms.push({bud,flower,points,size,delay:.32+i*.29})
  })
  surface.className='spatial'
  surface.hidden=false
  let frame,done
  function run(){
    cancelAnimationFrame(frame)
    done=false
    const start=performance.now()
    function tick(now){
      const time=motion.matches?9:(now-start)/1000
      foliage.scale.y=Math.max(.001,smooth(time/1.65))
      wrapper.style.opacity=smooth(time/.92)
      wrapper.style.transform='translateY('+((1-smooth(time/1.25))*16)+'%)'
      for(const {bud,flower,points,size,delay} of blooms){
        const t=time-delay
        bud.visible=t>0
        bud.scale.setScalar(size*(.7+.3*smooth(t/1.6)))
        points.visible=t<1.18
        points.material.uniforms.phase.value=t
        flower.visible=t>.84
        flower.material.opacity=smooth((t-.84)/.32)
        flower.morphTargetInfluences[0]=smooth((t-1.09)/1.94)
      }
      renderer.render(world,camera)
      done=time>7.25
      if(!done) frame=requestAnimationFrame(tick)
    }
    tick(start)
  }
  find('#replay').onclick=run
  window.restartIfReady=()=>{if(done)run()}
  motion.onchange=run
  surface.addEventListener('webglcontextrestored',run)
  run()
}
try { startGarden(THREE) } catch(error) {
  console.warn('Using the Canvas 2D bouquet',error)
  find("#flowers canvas").replaceWith(Object.assign(document.createElement("canvas"),{width:384,height:512,hidden:true}))
  const fallback=document.createElement('script')
  fallback.src='bloom.js'
  document.body.append(fallback)
}

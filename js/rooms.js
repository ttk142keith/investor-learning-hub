/* ============ NỘI THẤT (phòng cắt mặt trước) ============
   Chép nguyên từ bản thử ban-thu-thanh-pho-3d/rooms.js (16/11/2026). Đơn vị mét, mặt hở quay về camera.
   Interiors.room(isLaw) / floor(isLaw): phòng học kiểu gỗ ấm (isLaw=false) hoặc phòng tra cứu có cột, cán cân (isLaw=true).
   Interiors.podium(): bục tròn để xem nhân vật. Dùng ở Avatar.stage và Avatar.room (Nhà của bạn). */
const Interiors = (() => {
  const walnut='#a77652', oak='#cdac81', ink='#345751', pale='#f1e4c9';
  function floor(isLaw){
    const m=new Geometry.Mesh();
    m.slab(0,-.48,0,10.4,.30,7.65,'#938b75',oak,.22);
    m.slab(0,-.18,0,10.4,.17,7.65,oak,pale,.22);
    const tones=isLaw?['#e6dfcc','#ebe4d1']:['#d9be99','#dec49e'];
    for(let row=0;row<10;row++){
      let x=-5.02;
      for(let n=0;x<4.999;n++){
        const w=Math.min(n===0&&row%2?1.0:2.03,5.02-x);
        m.slab(x+w/2,-.01,-3.47+row*.76,w-.016,.024,.738,tones[(row+n)%2]);
        x+=w;
      }
    }
    return m;
  }
  function bookcase(m,x,z){
    const w=2.52;
    m.slab(x,0,z-.25,w,2.45,.14,'#765a45');
    for(const dx of [-w/2,w/2])m.slab(x+dx,0,z,.12,2.55,.63,walnut);
    const books=['#63867e','#d0a363','#ae7055','#ddcbaa','#4b686e','#8c9d74'];
    for(let shelf=0;shelf<3;shelf++){
      const y=.15+shelf*.77;m.slab(x,y,z,w,.1,.64,oak);
      for(let k=0;k<9;k++){
        if(k===6&&shelf===1)continue;
        const bx=x-1.05+k*.23,h=.40+((shelf*2+k*3)%5)*.052;
        m.slab(bx,y+.10,z+.06,.18,h,.40,books[(shelf*3+k)%books.length]);
        m.slab(bx,y+.19,z+.265,.135,.035,.018,pale);
      }
    }
    m.slab(x,2.46,z,w+.18,.13,.72,walnut,oak,.035);
  }
  function windowBay(m,x,width){
    const y=1.27,z=-3.47,h=2.35;
    m.slab(x,y,z,width,h,.19,'#b4c8b8','#d2d9c4');
    m.slab(x,y+.15,z+.11,width-.23,h-.29,.045,'#b1d2cf');
    const skyline=['#94b5af','#9bbdb6','#85a8a4'];
    for(let i=0;i<8;i++){
      const bw=(width-.28)/8,bh=.29+(i*5%7)*.13;
      m.slab(x-width/2+.14+bw*(i+.5),y+.16,z+.14,bw-.02,bh,.024,skyline[i%3]);
    }
    for(const d of [-1,0,1])m.slab(x+d*(width-.16)/2,y,z+.17,.085,h,.09,pale);
    m.slab(x,y+1.57,z+.18,width,.08,.09,pale);
    m.slab(x,y-.03,z+.14,width+.22,.13,.43,oak,pale);
  }
  function plant(m,x,z,k){
    m.drum(x,.03,z,.33*k,.33*k,.55*k,'#cbac87',12,1.22,pale);
    m.drum(x,.55*k,z,.07*k,.07*k,.79*k,'#8e7756',8);
    m.dome(x,1.36*k,z,.55*k,.70*k,.49*k,'#8ca475',11,5);
    m.dome(x-.29*k,1.35*k,z+.18*k,.35*k,.43*k,.34*k,'#a1b487',9,4);
  }
  function desk(m,x,z){
    for(const u of [-1.38,1.38])for(const v of [-.54,.54])
      m.slab(x+u,0,z+v,.13,1.21,.13,walnut);
    m.slab(x,1.16,z,3.14,.15,1.49,walnut,oak,.09);
    m.slab(x-.23,1.31,z+.04,1.35,.035,.78,ink,ink,.035);
    for(const d of [-1,1]){
      const bx=x-.23+d*.30;
      m.slab(bx,1.346,z+.04,.58,.065,.67,'#cdb792','#fff4d5');
      for(let i=0;i<3;i++)m.slab(bx,1.412,z-.10+i*.13,.39,.009,.018,'#9c9e89');
    }
    m.drum(x+1.03,1.31,z-.14,.13,.13,.22,'#9cbbb0',12);
    m.drum(x+1.03,1.531,z-.14,.105,.105,.01,'#715440',12);
    m.slab(x-1.04,1.31,z-.24,.4,.11,.54,'#567971',ink,.02);
  }
  function emblem(m,isLaw){
    m.slab(-2.25,1.95,-3.45,2.37,1.35,.15,oak);
    m.slab(-2.25,2.04,-3.35,2.18,1.16,.03,'#456a60');
    const brass='#e5cb8f';
    if(isLaw){
      m.slab(-2.25,2.25,-3.30,.05,.73,.045,brass);
      m.slab(-2.25,2.93,-3.30,1.23,.05,.04,brass);
      for(const dx of [-.49,.49]){
        const x=-2.25+dx;
        m.slab(x,2.61,-3.30,.028,.32,.04,brass);
        m.face([[x-.20,2.62,-3.26],[x+.20,2.62,-3.26],[x+.09,2.49,-3.26],[x-.09,2.49,-3.26]],brass);
      }
      m.slab(-2.25,2.23,-3.30,.44,.055,.05,brass);
    }else{
      for(let i=0;i<5;i++)m.slab(-2.85+i*.29,2.21,-3.30,.18,.22+i*.135,.04,brass);
    }
  }
  function consultationTable(m){
    const x=-.50,z=-.60;
    m.drum(x,.10,z,.70,.55,.13,'#7d8173',20);
    m.drum(x,.23,z,.19,.19,.92,'#a08d69',12);
    m.drum(x,1.15,z,1.61,1.01,.17,'#86735a',32,1,'#d2b48b');
    for(let i=0;i<2;i++){
      m.slab(x-.47+i*.60,1.32,z+.06,.55,.06,.64,pale,'#f9efd6',.02);
      for(let k=0;k<3;k++)m.slab(x-.47+i*.60,1.383,z-.11+k*.10,.35,.008,.014,'#a2a391');
    }
    for(const side of [-1,1]){
      m.group(x+side*1.87,.10,z,-side*Math.PI/2,()=>{
        for(const dx of [-.27,.27])for(const dz of [-.23,.23])m.slab(dx,0,dz,.09,.57,.09,walnut);
        m.slab(0,.54,0,.77,.15,.69,'#536c69','#788e81',.09);
        m.slab(0,.66,-.28,.74,.57,.13,'#536c69','#788e81',.05);
      });
    }
  }
  function room(isLaw){
    const m=new Geometry.Mesh();
    const wall=isLaw?'#d8dfcf':'#edddba';
    m.slab(0,0,-3.66,10.28,4.09,.18,wall,pale);
    m.slab(-5.06,0,-.49,.18,3.15,6.40,wall,pale);
    m.slab(0,.02,-3.51,10.1,.39,.13,'#b9a680');
    m.slab(-4.92,.02,-.49,.12,.39,6.4,'#b9a680');
    m.slab(0,4.05,-3.66,10.38,.14,.30,oak,pale);
    windowBay(m,2.02,4.90);m.group(0,.56,0,0,()=>emblem(m,isLaw));
    bookcase(m,-2.72,-2.80);
    if(isLaw){
      for(const x of [-.65,4.65]){
        m.slab(x,0,-2.89,.58,.17,.58,pale);
        m.drum(x,.17,-2.89,.23,.23,3.41,'#e3d7b6',12,.88);
        m.slab(x,3.58,-2.89,.58,.17,.58,pale);
      }
    }
    m.slab(.23,.025,.16,6.99,.026,4.61,isLaw?'#94aaa1':'#94a994',undefined,.16);
    m.slab(.23,.052,.16,6.72,.015,4.33,'#ced2af',undefined,.13);
    m.slab(.23,.068,.16,6.55,.017,4.16,isLaw?'#89a599':'#91a48b',undefined,.12);
    if(isLaw)m.group(-.30,.027,-.25,0,()=>consultationTable(m),.60);
    else m.group(-.38,.085,-.68,0,()=>desk(m,0,0),.58);
    plant(m,4.13,-1.75,1.14);
    m.group(-4.53,.02,.31,Math.PI/2,()=>bookcase(m,0,0));
    return m;
  }
  function podium(){
    const m=new Geometry.Mesh();
    m.drum(0,-.25,0,1.46,1.46,.13,'#929d86',48,1.025);
    m.drum(0,-.12,0,1.50,1.50,.045,'#bea269',48);
    m.drum(0,-.075,0,1.50,1.50,.10,'#c3c9b4',48,.99,'#e4e4cc');
    return m;
  }
  return {floor,room,podium};
})();

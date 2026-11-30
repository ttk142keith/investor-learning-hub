/* ============ BỘ VẼ 3D NHẸ (màu đỉnh, đổ bóng mềm) ============
   Lấy từ bản thử ban-thu-thanh-pho-3d/geometry.js (16/11/2026), thêm:
   - camera.unproject: đổi điểm trên màn hình về mặt đất (chạm để đi);
   - renderer.part(key, build): nạp lưới một lần rồi dùng lại (nhân vật, các dáng bước);
   - renderer.dispose(): trả lại ngữ cảnh WebGL khi đóng khung xem nhân vật;
   - bản vẽ 2D dự phòng tổng quát cho máy không có WebGL (đặc tả: "chế độ nhẹ").
   29/11/2026: chuyển sắc bề mặt cong, cạnh vát, bóng bốn lớp và lưới nhẹ theo từng Mesh.
   Không cần thư viện ngoài (không còn three.js), nên mở file trực tiếp vẫn chạy khi không có mạng.
   Đơn vị: mét. y hướng lên; mặt trước của mô hình quay về +z. */
const Geometry = (() => {
  const circle = (rx, rz, n) => Array.from({ length: n }, (_, i) => {
    const a = i * Math.PI * 2 / n;
    return [Math.cos(a) * rx, Math.sin(a) * rz];
  });
  class Mesh {
    constructor({ simple = false } = {}) { this.faces = []; this.pose = [0, 0, 0, 0, 1]; this.owner = null; this.simple = simple; }
    group(x, y, z, angle, build, scale = 1) {
      const previous = this.pose;
      this.pose = [...this.point([x, y, z]), previous[3] + angle, previous[4] * scale];
      build();
      this.pose = previous;
    }
    point([x, y, z]) {
      const [dx, dy, dz, a, k] = this.pose, c = Math.cos(a), s = Math.sin(a);
      return [dx + k * (c * x + s * z), dy + k * y, dz + k * (-s * x + c * z)];
    }
    face(points, hex, light = 1, vertexLight = null) {
      const n = parseInt(hex.slice(1), 16);
      const rgb = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.min(255, Math.round(v * light)));
      const colors = vertexLight && vertexLight.map(k => [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * k)))));
      this.faces.push({ p: points.map(p => this.point(p)), rgb, colors, owner: this.owner });
    }
    rings(lower, upper, y0, y1, color, topColor = color) {
      const a = this.pose[3], c = Math.cos(a), s = Math.sin(a);
      for (let i = 0; i < lower.length; i++) {
        const j = (i + 1) % lower.length, [x, z] = lower[i], [xx, zz] = lower[j];
        const length = Math.hypot(xx - x, zz - z) || 1;
        const nx = (zz - z) / length, nz = -(xx - x) / length;
        const intensity = .84 + .12 * (-(nx * c + nz * s) * .78 + (-nx * s + nz * c) * .63);
        this.face([[x, y0, z], [xx, y0, zz], [upper[j][0], y1, upper[j][1]], [upper[i][0], y1, upper[i][1]]], color, intensity);
      }
      this.face(upper.map(([x, z]) => [x, y1, z]), topColor, 1.035);
    }
    slab(x, y, z, w, h, d, color, topColor = color, bevel = 0) {
      const a = w / 2, b = d / 2, k = Math.min(a, b, bevel);
      const shape = k ? [[-a + k, -b], [a - k, -b], [a, -b + k], [a, b - k], [a - k, b], [-a + k, b], [-a, b - k], [-a, -b + k]] : [[-a, -b], [a, -b], [a, b], [-a, b]];
      const ring = shape.map(([rx, rz]) => [x + rx, z + rz]);
      this.rings(ring, ring, y, y + h, color, topColor);
    }
    drum(x, y, z, rx, rz, h, color, n = 16, topScale = 1, topColor = color) {
      if (this.simple) n = Math.min(n, 12);
      const shape = circle(rx, rz, n);
      this.rings(shape.map(([a, b]) => [x + a, z + b]), shape.map(([a, b]) => [x + a * topScale, z + b * topScale]), y, y + h, color, topColor);
    }
    dome(x, y, z, rx, ry, rz, color, n = 12, bands = 6) {
      if (this.simple) { n = Math.min(n, 8); bands = Math.min(bands, 3); }
      const shape = circle(rx, rz, n);
      for (let j = 0; j < bands; j++) {
        const a = -Math.PI / 2 + Math.PI * j / bands, b = a + Math.PI / bands;
        const ring = t => shape.map(([dx, dz]) => [x + Math.cos(t) * dx, z + Math.cos(t) * dz]);
        this.rings(ring(a), ring(b), y + ry * Math.sin(a), y + ry * Math.sin(b), color);
      }
    }
    roof(x, y, z, w, d, h, ridge, color) {
      const shape = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u, z + v]);
      this.rings(shape(w / 2, d / 2), shape(ridge / 2, .07), y, y + h, color);
    }
    disc(x, y, z, rx, rz, color) {
      this.face(circle(rx, rz, 24).map(([a, b]) => [x + a, y, z + b]), color);
    }
    softBox(x, y, z, w, h, d, color, bevel = .06) {
      if (this.simple) { this.slab(x, y, z, w, h, d, color); return; }
      const k = Math.min(bevel, w / 4, h / 3, d / 4);
      const ring = (a, b) => [[-a+k,-b],[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k]].map(([u,v]) => [x+u,z+v]);
      const outer = ring(w / 2, d / 2), inner = ring(w / 2 - k, d / 2 - k);
      this.rings(inner, outer, y, y+k, color);
      this.rings(outer, outer, y+k, y+h-k, color);
      this.rings(outer, inner, y+h-k, y+h, color);
    }
  }

  /* Camera chiếu song song (kiểu sa bàn). angle: xoay quanh trục đứng; tilt: góc nhìn xuống */
  // Màu theo pháp tuyến tại từng đỉnh: dùng chung cho cây, vòm và nhân vật.
  function curvedSurface(m,point,color,columns,rows){
    if(m.simple){columns=Math.min(columns,10);rows=Math.min(rows,4);}
    const ring=v=>Array.from({length:columns},(_,i)=>point(i*2*Math.PI/columns,v));
    const shade=(a,v)=>{
      const t=Math.max(.0001,Math.min(.9999,v)),eps=.00005;
      const p=point(a-eps,t),q=point(a+eps,t),r=point(a,t-eps),s=point(a,t+eps);
      const u=q.map((n,i)=>n-p[i]),w=s.map((n,i)=>n-r[i]);
      let nx=u[1]*w[2]-u[2]*w[1],ny=u[2]*w[0]-u[0]*w[2],nz=u[0]*w[1]-u[1]*w[0];
      const ca=Math.cos(m.pose[3]),sa=Math.sin(m.pose[3]),xx=nx*ca+nz*sa; nz=-nx*sa+nz*ca;nx=xx;
      return .87+.18*(-.44*nx+.72*ny+.52*nz)/(Math.hypot(nx,ny,nz)||1);
    };
    let lower=ring(0);
    for(let row=1;row<=rows;row++){
      const upper=ring(row/rows);
      for(let i=0;i<columns;i++){
        const j=(i+1)%columns,a=lower[i],b=lower[j],c=upper[i],d=upper[j];
        const edge=b.map((v,k)=>v-a[k]+d[k]-c[k]),rise=c.map((v,k)=>v-a[k]+d[k]-b[k]);
        const nx=edge[1]*rise[2]-edge[2]*rise[1],ny=edge[2]*rise[0]-edge[0]*rise[2],nz=edge[0]*rise[1]-edge[1]*rise[0];
        const light=(-.44*nx+.72*ny+.52*nz)/(Math.hypot(nx,ny,nz)||1);
        m.face([a,b,d,c],color,.91+.12*light,m.simple?null:[shade(i*2*Math.PI/columns,(row-1)/rows),shade((i+1)*2*Math.PI/columns,(row-1)/rows),shade((i+1)*2*Math.PI/columns,row/rows),shade(i*2*Math.PI/columns,row/rows)]);
      }
      lower=upper;
    }
  }
  function oval(m,x,y,z,rx,ry,rz,color,roll=0,columns=14,rows=8){
    const cr=Math.cos(roll),sr=Math.sin(roll);
    curvedSurface(m,(a,v)=>{
      const b=(v-.5)*Math.PI,dx=rx*Math.cos(b)*Math.sin(a),dy=ry*Math.sin(b);
      return [x+dx*cr-dy*sr,y+dx*sr+dy*cr,z+rz*Math.cos(b)*Math.cos(a)];
    },color,columns,rows);
  }
  function roofTiles(m,x,y,z,w,d,h,ridge){
    if(m.simple)return;
    const surface=(u,v)=>y+h*Math.min(1,(w/2-Math.abs(u))/((w-ridge)/2),(d/2-Math.abs(v))/(d/2-.07))+.012;
    for(let i=1;i<12;i++){
      const u=-w/2+w*i/12;
      for(let j=0;j<12;j++){
        const v=-d/2+d*j/12,v1=v+d/12;
        m.face([[x+u-.009,surface(u-.009,v),z+v],[x+u+.009,surface(u+.009,v),z+v],[x+u+.009,surface(u+.009,v1),z+v1],[x+u-.009,surface(u-.009,v1),z+v1]],'#af6949');
      }
    }
    for(let j=1;j<9;j++){
      const v=-d/2+d*j/9;
      for(let i=0;i<10;i++){
        const u=-w/2+w*i/10,u1=u+w/10;
        m.face([[x+u,surface(u,v-.008),z+v-.008],[x+u1,surface(u1,v-.008),z+v-.008],[x+u1,surface(u1,v+.008),z+v+.008],[x+u,surface(u,v+.008),z+v+.008]],'#e09b70');
      }
    }
  }
  function camera(angle, scale, ox, oy, tilt = .47) {
    const c = Math.cos(angle), s = Math.sin(angle), up = Math.cos(tilt), down = Math.sin(tilt);
    return {
      scale, ox, oy, c, s, up, down,
      project([x, y, z]) {
        const forward = x * s + z * c;
        return [ox + scale * (x * c - z * s), oy + scale * (forward * down - y * up), forward * up + y * down];
      },
      /* Điểm màn hình (px) -> điểm trên mặt phẳng ngang có độ cao y */
      unproject(sx, sy, y = 0) {
        const u = (sx - ox) / scale, f = ((sy - oy) / scale + y * up) / down;
        return [u * c + f * s, -u * s + f * c];
      }
    };
  }

  function triangles(mesh) {
    let n = 0; for (const f of mesh.faces) n += f.p.length - 2;
    return n;
  }

  /* parts: [{mesh, x, z, y, angle, scale, shadow}] — phần tử đầu là nền (nhận bóng), các phần sau đổ bóng lên nền.
     shadow:false để một phần không đổ bóng. static:true (chỉ bản 2D) để giữ lại phép chiếu khi camera không đổi. */
  function renderer(canvas) {
    let gl = null;
    if (new URLSearchParams(location.search).get('render') !== '2d') {
      try { gl = canvas.getContext('webgl', { alpha: true, antialias: true, stencil: true, premultipliedAlpha: true }); } catch (e) { gl = null; }
    }
    const cache = new Map();
    if (!gl) return fallback(canvas, cache);

    const program = gl.createProgram();
    function shader(type, source) {
      const sh = gl.createShader(type); gl.shaderSource(sh, source); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program, sh);
    }
    shader(gl.VERTEX_SHADER, `attribute vec3 position,color; uniform vec4 camera,screen,model; uniform vec2 sizeLift; uniform mediump vec3 shadeOffset; uniform mediump float shadow; varying lowp vec3 ink;
      void main(){vec3 p=vec3(model.x, sizeLift.y, model.y)+sizeLift.x*vec3(position.x*model.z+position.z*model.w,position.y,-position.x*model.w+position.z*model.z);
        if(shadow>.5){p.x+=p.y*.28+shadeOffset.x;p.z-=p.y*.16+shadeOffset.y;p.y=.098;}
        float f=p.x*camera.y+p.z*camera.x;
        vec2 xy=vec2(p.x*camera.x-p.z*camera.y,f*camera.w-p.y*camera.z);
        gl_Position=vec4(xy*screen.xy+screen.zw,-(f*camera.z+p.y*camera.w)/140.,1.);ink=color;}`);
    shader(gl.FRAGMENT_SHADER, 'precision mediump float; uniform float shadow; uniform vec3 shadeOffset; varying lowp vec3 ink; void main(){gl_FragColor=shadow>.5?vec4(.18,.24,.19,shadeOffset.z):vec4(ink,1.);}');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    const pos = gl.getAttribLocation(program, 'position'), col = gl.getAttribLocation(program, 'color');
    gl.enableVertexAttribArray(pos); gl.enableVertexAttribArray(col);
    const cam = gl.getUniformLocation(program, 'camera'), screen = gl.getUniformLocation(program, 'screen'), model = gl.getUniformLocation(program, 'model'), shadow = gl.getUniformLocation(program, 'shadow');
    const sizeLift = gl.getUniformLocation(program, 'sizeLift');
    const shadeOffset = gl.getUniformLocation(program, 'shadeOffset');
    let alive = true;
    function upload(mesh) {
      const data = new Float32Array(triangles(mesh) * 18); let k = 0;
      for (const f of mesh.faces) {
        const p = f.p;
        for (let j = 1; j < p.length - 1; j++) for (const i of [0, j, j + 1]) {
          const rgb = f.colors ? f.colors[i] : f.rgb;
          data[k++] = p[i][0]; data[k++] = p[i][1]; data[k++] = p[i][2]; data[k++] = rgb[0]/255; data[k++] = rgb[1]/255; data[k++] = rgb[2]/255;
        }
      }
      const buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return { buffer, count: data.length / 6 };
    }
    return {
      gl: true,
      upload,
      release(part) { if (part && part.buffer && alive) gl.deleteBuffer(part.buffer); },
      part(key, build) { if (!cache.has(key)) cache.set(key, upload(build())); return cache.get(key); },
      dispose() {
        if (!alive) return; alive = false;
        cache.forEach(p => gl.deleteBuffer(p.buffer)); cache.clear();
        const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
      },
      draw(parts, v, w, h) {
        if (!alive || !canvas.width || !canvas.height) return;
        gl.viewport(0, 0, canvas.width, canvas.height); gl.stencilMask(255);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
        gl.uniform4f(cam, v.c, v.s, v.up, v.down);
        gl.uniform4f(screen, 2 * v.scale / w, -2 * v.scale / h, 2 * v.ox / w - 1, 1 - 2 * v.oy / h);
        function renderPart({ mesh, x = 0, z = 0, angle = 0, scale = 1, y = 0 }) {
          if (!mesh || !mesh.count) return;
          gl.uniform4f(model, x, z, Math.cos(angle), Math.sin(angle));
          gl.uniform2f(sizeLift, scale, y);
          gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
          gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(col, 3, gl.FLOAT, false, 24, 12);
          gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
        }
        // Đánh dấu mặt nền để bóng đổ dừng ở mép sa bàn.
        gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.uniform1f(shadow, 0); renderPart(parts[0]);
        gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        // Bốn lớp bóng lệch nhẹ. Mỗi điểm chỉ nhận một bóng trong từng lớp.
        gl.depthMask(false); gl.uniform1f(shadow, 1); gl.stencilMask(2);
        for (const [dx,dz,alpha] of [[-.16,-.10,.045],[.16,-.10,.045],[0,.16,.045],[0,0,.105]]) {
          gl.clearStencil(0); gl.clear(gl.STENCIL_BUFFER_BIT);
          gl.stencilFunc(gl.EQUAL, 1, 3); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INVERT);
          gl.uniform3f(shadeOffset, dx, dz, alpha);
          parts.slice(1).forEach(p => { if (p.shadow !== false) renderPart(p); });
        }
        gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(shadow, 0);
        parts.slice(1).forEach(renderPart);
      }
    };
  }

  /* Canvas 2D: giữ phép chiếu của cảnh tĩnh, trộn mặt nhân vật theo độ sâu.
     Người đi phía sau công trình được che đúng, không vẽ đè toàn bộ lên lớp nền. */
  function fallback(canvas, cache) {
    const ctx = canvas.getContext('2d');
    let sig = null, groundFaces = [], staticFaces = [];
    const upload = mesh => ({ faces: mesh.faces.map(f => ({ p: f.p, ink: 'rgb(' + f.rgb.join(',') + ')' })) });
    function project(list, view) {
      const faces = [];
      for (const { mesh, x = 0, z = 0, angle = 0, scale = 1, y = 0 } of list) {
        if (!mesh) continue;
        const c = Math.cos(angle), s = Math.sin(angle), origin = view.project([x, y, z]);
        const ux = scale * (c * view.c + s * view.s), uz = scale * (s * view.c - c * view.s);
        const fx = scale * (c * view.s - s * view.c), fz = scale * (s * view.s + c * view.c);
        for (const f of mesh.faces) {
          const p = new Array(f.p.length); let depth = 0;
          for (let i = 0; i < f.p.length; i++) {
            const v = f.p[i], forward = v[0] * fx + v[2] * fz, lift = v[1] * scale;
            depth += origin[2] + forward * view.up + lift * view.down;
            p[i] = [origin[0] + view.scale * (v[0] * ux + v[2] * uz), origin[1] + view.scale * (forward * view.down - lift * view.up)];
          }
          faces.push({ p, ink: f.ink, depth: depth / p.length });
        }
      }
      return faces;
    }
    function paint(f) {
      ctx.fillStyle = f.ink; ctx.beginPath(); ctx.moveTo(f.p[0][0], f.p[0][1]);
      for (let i = 1; i < f.p.length; i++) ctx.lineTo(f.p[i][0], f.p[i][1]);
      ctx.closePath(); ctx.fill();
    }
    return {
      gl: false,
      upload,
      release() {},
      part(key, build) { if (!cache.has(key)) cache.set(key, upload(build())); return cache.get(key); },
      dispose() { cache.clear(); },
      draw(parts, view, w, h, dpr) {
        if (!canvas.width || !canvas.height) return;
        const fixed = parts.slice(1).filter(p => p.static), moving = parts.slice(1).filter(p => !p.static);
        const fixedParts = [parts[0], ...fixed];
        const key = [view.scale, view.ox, view.oy, view.c, view.s, view.down, canvas.width, canvas.height,
          ...fixedParts.flatMap(p => [p.x || 0, p.y || 0, p.z || 0, p.angle || 0, p.scale === undefined ? 1 : p.scale])].join('|');
        const meshes = fixedParts.map(p => p.mesh);
        if (!sig || sig.key !== key || sig.meshes.length !== meshes.length || sig.meshes.some((m, i) => m !== meshes[i])) {
          groundFaces = project([parts[0]], view);
          staticFaces = project(fixed, view).sort((a, b) => a.depth - b.depth);
          sig = { key, meshes };
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); groundFaces.forEach(paint);
        const actors = project(moving, view).sort((a, b) => a.depth - b.depth);
        let i = 0, j = 0;
        while (i < staticFaces.length || j < actors.length) {
          if (j === actors.length || (i < staticFaces.length && staticFaces[i].depth <= actors[j].depth)) paint(staticFaces[i++]);
          else paint(actors[j++]);
        }
      }
    };
  }

  /* Khung canvas tự co giãn theo phần tử chứa: trả về {canvas, w, h, dpr, fit()} */
  function surface(el, maxDpr = 1.75) {
    const canvas = document.createElement('canvas');
    el.appendChild(canvas);
    const s = { canvas, w: 1, h: 1, dpr: 1 };
    s.fit = () => {
      const r = el.getBoundingClientRect();
      s.w = Math.max(1, r.width); s.h = Math.max(1, r.height);
      s.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const W = Math.round(s.w * s.dpr), H = Math.round(s.h * s.dpr);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      return s;
    };
    return s;
  }

  return { Mesh, camera, renderer, surface, circle, curvedSurface, oval, roofTiles };
})();

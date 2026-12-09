// Mesa de firma: la Constitución en grande, un tintero y la pluma.
// Se agarra la pluma, se firma solo en el recuadro y, al devolverla al tintero, termina.
import * as THREE from 'three';

const DOC_W = 0.40, DOC_H = 0.52;                       // metros
const ZONA = { u0: 0.10, u1: 0.90, v0: 0.69, v1: 0.92 }; // recuadro de firma (v desde arriba)
const TINTERO = new THREE.Vector3(0.29, 0, 0.12);
const BOCA = new THREE.Vector3(TINTERO.x, 0.055, TINTERO.z);
const AGARRE = 0.07;                                    // de la punta a donde se sostiene
const INCLINACION = 20 * Math.PI / 180;                  // tapa inclinada hacia quien firma, como atril
const MIN_TRAZO = 0.03;                                 // metros de tinta para darlo por firmado

export function crearMesaFirma({ textos, cartel, alFirmar }) {
  const base = new THREE.Group();   // posición y giro; sostiene las patas, que quedan verticales
  base.visible = false;
  const mesa = new THREE.Group();   // la tapa y todo lo que va encima, inclinados
  mesa.rotation.x = INCLINACION;
  base.add(mesa);
  const mat = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const madera = mat(0x4a2a16, 0.55), laton = mat(0xd0a54e, 0.3, 1);

  // ---------- Mesa (el origen es el centro de la tapa) ----------
  const tapa = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.035, 0.62), madera);
  tapa.position.y = -0.0175;
  mesa.add(tapa);
  const patas = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 1, 12), madera);
    p.position.set(x * 0.37, 0, z * 0.27 * Math.cos(INCLINACION));
    p.userData.z = z * 0.27;
    base.add(p);
    return p;
  });

  // ---------- Documento ----------
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const textura = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
  const W = 1024, H = Math.round(W * DOC_H / DOC_W);
  const [cDoc, g] = lienzo(W, H);
  const gr = g.createRadialGradient(W / 2, H * 0.4, 80, W / 2, H / 2, H * 0.75);
  gr.addColorStop(0, '#f8efd6'); gr.addColorStop(1, '#d9bd85');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#a77b2a'; g.lineWidth = 6; g.strokeRect(26, 26, W - 52, H - 52);
  g.textAlign = 'center'; g.fillStyle = '#2e2010';
  g.font = 'italic 46px Georgia, serif'; g.fillText(textos.titulo, W / 2, 112);
  g.font = 'bold 96px Georgia, serif'; g.fillText(textos.anio, W / 2, 214);
  // preámbulo, cortado en renglones y achicado hasta que entre sobre el recuadro
  const tope = ZONA.v0 * H - 80;
  let tam = 38, renglones;
  do {
    g.font = `${tam}px Georgia, serif`;
    renglones = [''];
    for (const palabra of textos.preambulo.split(' ')) {
      const prueba = (renglones.at(-1) + ' ' + palabra).trim();
      if (g.measureText(prueba).width > W - 160) renglones.push(palabra);
      else renglones[renglones.length - 1] = prueba;
    }
    tam -= 1;
  } while (270 + renglones.length * (tam + 1) * 1.35 > tope && tam > 22);
  renglones.forEach((r, k) => g.fillText(r, W / 2, 290 + k * (tam + 1) * 1.35));
  const zx = ZONA.u0 * W, zy = ZONA.v0 * H, zw = (ZONA.u1 - ZONA.u0) * W, zh = (ZONA.v1 - ZONA.v0) * H;
  g.fillStyle = 'rgba(255,252,240,.55)'; g.fillRect(zx, zy, zw, zh);
  g.setLineDash([18, 12]); g.lineWidth = 5; g.strokeStyle = '#8a5a1c'; g.strokeRect(zx, zy, zw, zh); g.setLineDash([]);
  g.fillStyle = '#7a4d16'; g.font = 'bold 36px Georgia, serif'; g.fillText(textos.firma_aca, W / 2, zy - 18);

  const plano = (w, h, material) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.rotation.x = -Math.PI / 2; mesa.add(m); return m; };
  const texDoc = textura(cDoc);
  const doc = plano(DOC_W, DOC_H, new THREE.MeshBasicMaterial({ map: texDoc, color: 0xe6e6e6, toneMapped: false }));
  doc.position.y = 0.002;

  // La tinta va en una capa propia del tamaño exacto del recuadro: afuera no hay dónde manchar.
  const zonaW = (ZONA.u1 - ZONA.u0) * DOC_W, zonaH = (ZONA.v1 - ZONA.v0) * DOC_H;
  const [cTinta, gt] = lienzo(Math.round(zw), Math.round(zh));
  const texTinta = textura(cTinta);
  const capa = plano(zonaW, zonaH, new THREE.MeshBasicMaterial({ map: texTinta, transparent: true, depthWrite: false }));
  capa.position.set(((ZONA.u0 + ZONA.u1) / 2 - 0.5) * DOC_W, 0.0032, ((ZONA.v0 + ZONA.v1) / 2 - 0.5) * DOC_H);

  // ---------- Tintero ----------
  const vidrio = mat(0x14213a, 0.15, 0.5);
  const tintero = new THREE.Group();
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.042, 0.048, 32), vidrio); cuerpo.position.y = 0.024;
  const cuello = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 12, 40), laton); cuello.rotation.x = Math.PI / 2; cuello.position.y = 0.052;
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.003, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffd77a }));
  aro.rotation.x = Math.PI / 2; aro.position.y = 0.004; aro.visible = false;
  tintero.add(cuerpo, cuello, aro);
  tintero.position.copy(TINTERO);
  mesa.add(tintero);

  // ---------- Pluma (el origen es la punta) ----------
  const pluma = new THREE.Group();
  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.022, 10), laton); punta.rotation.x = Math.PI; punta.position.y = 0.011;
  const canon = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.0045, 0.13, 10), mat(0xf1e6c8, 0.5)); canon.position.y = 0.086;
  const forma = new THREE.Shape();
  forma.moveTo(0, 0.08); forma.quadraticCurveTo(0.036, 0.13, 0.016, 0.235); forma.quadraticCurveTo(-0.03, 0.17, 0, 0.08);
  const barbas = new THREE.Mesh(new THREE.ShapeGeometry(forma, 16), new THREE.MeshStandardMaterial({ color: 0xfdfaf0, roughness: 0.8, side: THREE.DoubleSide, emissive: 0x333028 }));
  pluma.add(punta, canon, barbas);
  mesa.add(pluma);

  const EN_TINTERO = { pos: new THREE.Vector3(TINTERO.x, 0.012, TINTERO.z), rot: new THREE.Euler(-0.1, 0, -0.3) };
  const ESCRIBIENDO = new THREE.Euler(0.45, 0, -0.5);
  const EJE = new THREE.Vector3(0, 1, 0).applyEuler(ESCRIBIENDO);

  // ---------- Carteles de ayuda ----------
  const pistas = Object.fromEntries(['tomar', 'firmar', 'devolver'].map((k) => {
    const c = cartel(textos[`pista_${k}`], { ancho: 0.5, tam: 54, fondo: 'rgba(7,9,16,.75)' });
    c.position.set(0, 0.2, -0.34);
    mesa.add(c);
    return [k, c];
  }));

  // ---------- Estado ----------
  let duenio = null, previo = null, trazo = 0, activa = false, cierre = -1, aparece = 1;
  const _p = new THREE.Vector3();

  function guardar() { pluma.position.copy(EN_TINTERO.pos); pluma.rotation.copy(EN_TINTERO.rot); }
  function pista() {
    const cual = trazo >= MIN_TRAZO ? 'devolver' : duenio ? 'firmar' : 'tomar';
    for (const k in pistas) pistas[k].visible = activa && k === cual;
    aro.visible = activa && duenio !== null && trazo >= MIN_TRAZO;
  }

  function abrir(posicion, giro) {
    base.position.copy(posicion);
    base.rotation.set(0, giro, 0);
    patas.forEach((p) => {
      const alto = posicion.y - 0.03 * Math.cos(INCLINACION) - p.userData.z * Math.sin(INCLINACION); // hasta la tapa inclinada
      p.scale.y = alto; p.position.y = alto / 2 - posicion.y;
    });
    gt.clearRect(0, 0, cTinta.width, cTinta.height); texTinta.needsUpdate = true;
    duenio = null; previo = null; trazo = 0; activa = true; cierre = -1; aparece = 0;
    base.visible = true;
    guardar(); pista();
    base.updateMatrixWorld(true);
  }
  function cerrar() { activa = false; duenio = null; previo = null; base.visible = false; }

  // Distancia de un punto (en coordenadas de la mesa) a la pluma
  const linea = new THREE.Line3();
  function distanciaAPluma(local) {
    linea.start.copy(pluma.position);
    linea.end.set(0, 0.2, 0).applyEuler(pluma.rotation).add(pluma.position);
    return linea.closestPointToPoint(local, true, _p).distanceTo(local);
  }

  // La punta se apoya en (x, altura, z); si "toca" y está en el recuadro, deja tinta.
  function escribir(tip, toca) {
    const x = (tip.x - capa.position.x) / zonaW + 0.5, y = (tip.z - capa.position.z) / zonaH + 0.5;
    if (!toca || x < 0 || x > 1 || y < 0 || y > 1) { previo = null; return; }
    const px = x * cTinta.width, py = y * cTinta.height;
    gt.strokeStyle = '#1b1240'; gt.lineWidth = 7; gt.lineCap = 'round'; gt.lineJoin = 'round';
    gt.beginPath();
    gt.moveTo(previo ? previo.x : px, previo ? previo.y : py);
    gt.lineTo(px + 0.1, py);
    gt.stroke();
    if (previo) trazo += Math.hypot((px - previo.x) / cTinta.width * zonaW, (py - previo.y) / cTinta.height * zonaH);
    previo = { x: px, y: py };
    texTinta.needsUpdate = true;
    pista();
  }

  // Agarrar con la mano o el mando: `mundo` es el punto del pellizco
  function agarrar(quien, mundo) {
    if (!activa || duenio !== null) return false;
    const local = mesa.worldToLocal(mundo.clone());
    if (distanciaAPluma(local) > 0.08) return false;
    duenio = quien; previo = null;
    pluma.rotation.copy(ESCRIBIENDO);
    pista();
    return true;
  }
  function mover(quien, mundo) {
    if (duenio !== quien) return;
    const tip = mesa.worldToLocal(mundo.clone()).addScaledVector(EJE, -AGARRE);
    const sobreMesa = Math.abs(tip.x) < 0.41 && Math.abs(tip.z) < 0.31;
    const toca = sobreMesa && tip.y < 0.014 && tip.y > -0.08;
    if (sobreMesa && Math.hypot(tip.x - TINTERO.x, tip.z - TINTERO.z) > 0.05) tip.y = Math.max(tip.y, 0.003); // no atraviesa la mesa
    pluma.position.copy(tip);
    escribir(tip, toca);
  }
  function soltar(quien) {
    if (duenio !== quien) return;
    duenio = null; previo = null;
    const cercaBoca = pluma.position.distanceTo(BOCA) < 0.12 ||
      _p.copy(pluma.position).addScaledVector(EJE, AGARRE).distanceTo(BOCA) < 0.12;
    if (cercaBoca) devolver();
    else { // queda apoyada en la mesa y se puede volver a agarrar
      pluma.position.set(THREE.MathUtils.clamp(pluma.position.x, -0.2, 0.38), 0.008, THREE.MathUtils.clamp(pluma.position.z, -0.28, 0.28));
      pluma.rotation.set(0, 0, -Math.PI / 2);
      pista();
    }
  }
  function devolver() {
    duenio = null; previo = null;
    guardar();
    if (trazo >= MIN_TRAZO) {
      activa = false;
      cierre = 1.8; // la mesa queda un momento mientras la luz sale del documento
      pista();
      alFirmar(mesa.localToWorld(new THREE.Vector3(0, 0.07, 0)));
    } else pista();
  }

  // Mouse: clic en la pluma para tomarla, arrastrar en el recuadro para firmar, clic en el tintero para dejarla
  const planoTapa = new THREE.Plane();
  const raton = {
    abajo(rayo) {
      if (!activa) return false;
      if (duenio === null) {
        if (!rayo.intersectObject(pluma, true)[0] && !rayo.intersectObject(tintero, true)[0]) return false;
        duenio = 'raton'; pluma.rotation.copy(ESCRIBIENDO); pista();
        return true;
      }
      if (duenio !== 'raton') return false;
      if (rayo.intersectObject(tintero, true)[0]) { devolver(); return true; }
      this.mover(rayo, true);
      return true;
    },
    mover(rayo, apretado) {
      if (duenio !== 'raton') return false;
      planoTapa.setFromNormalAndCoplanarPoint(
        new THREE.Vector3(0, 1, 0).transformDirection(mesa.matrixWorld), mesa.localToWorld(new THREE.Vector3(0, 0.003, 0)));
      if (!rayo.ray.intersectPlane(planoTapa, _p)) return true;
      const tip = mesa.worldToLocal(_p.clone());
      if (!apretado) tip.y = 0.03;
      pluma.position.copy(tip);
      escribir(tip, apretado);
      return true;
    },
    arriba() { previo = null; },
  };

  function actualizar(dt, ojos) {
    if (!base.visible) return;
    aparece = Math.min(1, aparece + dt * 2.5);
    doc.position.y = 0.002 + (1 - aparece) * 0.12;
    for (const k in pistas) if (pistas[k].visible) pistas[k].lookAt(ojos);
    if (aro.visible) aro.scale.setScalar(1 + 0.08 * Math.sin(performance.now() / 160));
    if (cierre >= 0 && (cierre -= dt) < 0) cerrar();
  }

  return { grupo: base, abrir, cerrar, agarrar, mover, soltar, raton, actualizar, get activa() { return activa; } };
}

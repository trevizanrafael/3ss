import * as THREE from 'three';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';

export type SaoPauloCityVariant = 'MORUMBI' | 'ALLIANZ' | 'NEO_QUIMICA';

function createSpTowerWindowTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 256;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 128, 256);

  for (let y = 10; y < 246; y += 12) {
    for (let x = 10; x < 118; x += 16) {
      const r = Math.random();
      ctx.fillStyle = r < 0.35 ? '#FDE68A' : r < 0.52 ? '#BAE6FD' : '#0F172A';
      ctx.fillRect(x, y, 9, 6);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Cenário urbano modular de São Paulo para o voo de drone inicial (0 custo durante os 90 min):
 * - MORUMBI: Colinas arborizadas do Jardim Leonor + Clube Social do SPFC com piscinas iluminadas
 * - ALLIANZ: Selva de espigões verticais de Perdizes / Água Branca + Av. Francisco Matarazzo
 * - NEO_QUIMICA: Esplanada monumental de Itaquera + Estação Corinthians-Itaquera (Metrô/CPTM) + Radial Leste
 */
export function buildSaoPauloCityscape(
  bag: StadiumResourceBag,
  variant: SaoPauloCityVariant,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Cityscape_SP_${variant}`;

  const groundMat = bag.trackMat(
    new THREE.MeshStandardMaterial({
      color: variant === 'MORUMBI' ? '#0F2417' : '#111827',
      roughness: 0.95,
    }),
  );
  const basePlane = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(920, 920)), groundMat);
  basePlane.rotation.x = -Math.PI / 2;
  basePlane.position.y = -0.36;
  group.add(basePlane);

  const winTex = bag.trackTex(createSpTowerWindowTexture());
  const towerMat = bag.trackMat(new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.55 }));
  const redBeaconMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#EF4444' }));
  const roadMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.85 }));
  const warmLightMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FBBF24' }));
  const treeMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.9 }));

  const beaconGeo = bag.trackGeo(new THREE.BoxGeometry(1.1, 1.1, 1.1));

  const addSkyscraper = (x: number, z: number, w: number, h: number, d: number) => {
    const b = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(w, h, d)), towerMat);
    b.position.set(x, h / 2 - 0.3, z);
    const beacon = new THREE.Mesh(beaconGeo, redBeaconMat);
    beacon.position.set(x, h + 0.4, z);
    group.add(b, beacon);
  };

  if (variant === 'MORUMBI') {
    // Complexo Social do São Paulo FC (Piscinas sociais iluminadas ao lado Leste/Nordeste do estádio!)
    const deckMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.7 }));
    const poolMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#22D3EE' }));
    const courtMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#991B1B', roughness: 0.8 }));

    const socialDeck = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(62, 0.5, 88)), deckMat);
    socialDeck.position.set(102, -0.1, -8);
    group.add(socialDeck);

    for (const [px, pz, pw, pd] of [
      [96, -24, 22, 26],
      [114, 6, 16, 22],
      [92, 18, 18, 14],
    ] as const) {
      const pool = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(pw, 0.62, pd)), poolMat);
      pool.position.set(px, -0.02, pz);
      group.add(pool);
    }

    const socialCourts = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(24, 0.56, 36)), courtMat);
    socialCourts.position.set(104, -0.05, 52);
    group.add(socialCourts);

    // Av. Jorge João Saad & Praça Roberto Gomes Pedrosa
    const avSaad = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(18, 0.2, 420)), roadMat);
    avSaad.position.set(-88, -0.25, 0);
    group.add(avSaad);

    // Mansões arborizadas do Morumbi + Horizonte da Marginal Pinheiros ao longe
    const canopyGeo = bag.trackGeo(new THREE.DodecahedronGeometry(6.5, 0));
    for (let i = 0; i < 38; i++) {
      const ang = (i / 38) * Math.PI * 2;
      const dist = 115 + (i % 4) * 26;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      if (tx > 65 && tx < 140 && Math.abs(tz) < 75) continue;
      const tree = new THREE.Mesh(canopyGeo, treeMat);
      tree.position.set(tx, 3.8, tz);
      group.add(tree);
    }

    for (let i = 0; i < 20; i++) {
      const sx = 185 + (i % 4) * 28;
      const sz = -210 + i * 22;
      addSkyscraper(sx, sz, 18, 48 + (i % 5) * 14, 18);
    }
  } else if (variant === 'ALLIANZ') {
    // Av. Francisco Matarazzo & Perdizes: paredão urbano colado à arena!
    const avMatarazzo = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(520, 0.22, 18)), roadMat);
    avMatarazzo.position.set(0, -0.24, -92);
    group.add(avMatarazzo);

    const ruaPalestra = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(520, 0.22, 14)), roadMat);
    ruaPalestra.position.set(0, -0.24, 90);
    group.add(ruaPalestra);

    for (let gx = -220; gx <= 220; gx += 38) {
      for (let gz = -220; gz <= 220; gz += 40) {
        if (Math.abs(gx) < 92 && Math.abs(gz) < 105) continue;
        const h = 34 + ((Math.abs(gx * 7 + gz * 3) % 5) * 14);
        addSkyscraper(gx, gz, 17, h, 17);
      }
    }
  } else {
    // NEO QUÍMICA ARENA — Esplanada Branca de Itaquera + Estação Metrô/CPTM + Radial Leste
    const esplanadeMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.78 }));
    const esplanade = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(195, 1.2, 230)), esplanadeMat);
    esplanade.position.set(0, -0.6, 0);
    group.add(esplanade);

    const radialLeste = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(640, 0.3, 22)), roadMat);
    radialLeste.position.set(0, -0.2, -128);
    group.add(radialLeste);

    // Estação Corinthians-Itaquera (longa cobertura vermelha e prata paralela à Radial Leste)
    const stationBodyMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.5 }));
    const metroRedMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.45 }));
    const station = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(190, 9.5, 24)), stationBodyMat);
    station.position.set(-10, 4.5, -158);
    const stationRoof = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(198, 2.2, 28)), metroRedMat);
    stationRoof.position.set(-10, 10.2, -158);
    group.add(station, stationRoof);

    // Luzes viárias da Radial Leste + Prédios da Zona Leste ao fundo
    const lampGeo = bag.trackGeo(new THREE.BoxGeometry(1.4, 0.6, 1.4));
    for (let x = -240; x <= 240; x += 24) {
      const l = new THREE.Mesh(lampGeo, warmLightMat);
      l.position.set(x, 4.5, -118);
      group.add(l);
    }

    for (let i = 0; i < 26; i++) {
      const ang = (i / 26) * Math.PI * 2;
      const r = 175 + (i % 3) * 35;
      addSkyscraper(Math.cos(ang) * r, Math.sin(ang) * r, 16, 26 + (i % 4) * 12, 16);
    }
  }

  return group;
}

import * as THREE from 'three';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';

export type NorteInteriorVariant = 'BELEM' | 'BRAGANCA' | 'MIRASSOL' | 'FORTALEZA' | 'RECIFE';

/**
 * Cenários regionais modulares do Norte, Nordeste e Interior Paulista para voo de drone (0 custo nos 90 min):
 * - BELEM: Túneis de mangueiras amazônicas gigantes + Baía do Guajará + quarteirões colados ao Baenão
 * - BRAGANCA: Colinas verdes da Serra da Mantiqueira + Lago do Taboão
 * - MIRASSOL: Casas térreas com telhados de barro coladas ao muro do Maião + avenidas arborizadas
 * - FORTALEZA: Esplanada costeira da Av. Alberto Craveiro + coqueiros e horizonte de Fortaleza
 * - RECIFE: Canais e pontes iluminadas do Rio Capibaribe cercando a Ilha do Retiro
 */
export function buildNorteInteriorCityscape(
  bag: StadiumResourceBag,
  variant: NorteInteriorVariant,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Cityscape_Regional_${variant}`;

  const groundMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#122418', roughness: 0.94 }));
  const ground = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(920, 920)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.36;
  group.add(ground);

  const treeMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.88 }));
  const houseMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.8 }));
  const roofClayMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.85 }));
  const towerMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.65 }));
  const waterMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#0E4F6E', roughness: 0.16, metalness: 0.72 }),
  );

  if (variant === 'BELEM') {
    // Baía do Guajará ao fundo Oeste + Mangueiras centenárias frondosas da Av. Almirante Barroso
    const bay = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(280, 0.25, 900)), waterMat);
    bay.position.set(-290, -0.22, 0);
    group.add(bay);

    const mangoCrown = bag.trackGeo(new THREE.DodecahedronGeometry(9.2, 1));
    for (let x = -180; x <= 180; x += 22) {
      const m1 = new THREE.Mesh(mangoCrown, treeMat);
      m1.position.set(x, 7.5, -86);
      const m2 = new THREE.Mesh(mangoCrown, treeMat);
      m2.position.set(x, 7.5, 86);
      group.add(m1, m2);
    }

    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const h = 18 + (i % 4) * 10;
      const b = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(18, h, 18)), towerMat);
      b.position.set(Math.cos(a) * 135, h / 2, Math.sin(a) * 135);
      group.add(b);
    }
  } else if (variant === 'BRAGANCA') {
    // Serra da Mantiqueira + Lago do Taboão
    const taboao = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(240, 0.25, 110)), waterMat);
    taboao.position.set(0, -0.22, -165);
    group.add(taboao);

    const hillMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.94 }));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const hill = new THREE.Mesh(bag.trackGeo(new THREE.ConeGeometry(85, 52, 7)), hillMat);
      hill.position.set(Math.cos(a) * 255, 22, Math.sin(a) * 255);
      group.add(hill);
    }
  } else if (variant === 'MIRASSOL') {
    // Casario simpático de interior com telhados cerâmicos colado atrás dos muros do Maião!
    const bodyGeo = bag.trackGeo(new THREE.BoxGeometry(11, 4.6, 11));
    const roofGeo = bag.trackGeo(new THREE.ConeGeometry(8.8, 2.8, 4));
    for (let gx = -150; gx <= 150; gx += 22) {
      for (let gz = -150; gz <= 150; gz += 22) {
        if (Math.abs(gx) < 62 && Math.abs(gz) < 74) continue;
        const h = new THREE.Mesh(bodyGeo, houseMat);
        h.position.set(gx, 2.3, gz);
        const r = new THREE.Mesh(roofGeo, roofClayMat);
        r.position.set(gx, 6.0, gz);
        r.rotation.y = Math.PI / 4;
        group.add(h, r);
      }
    }
  } else if (variant === 'RECIFE') {
    // Rio Capibaribe serpenteando ao redor da Ilha do Retiro + Pontes iluminadas do Recife!
    const riverWest = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(95, 0.25, 860)), waterMat);
    riverWest.position.set(-145, -0.22, 0);
    const bridgeMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.6 }));
    for (const bz of [-95, 85]) {
      const bridge = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(120, 2.4, 14)), bridgeMat);
      bridge.position.set(-145, 3.2, bz);
      group.add(bridge);
    }
    group.add(riverWest);

    for (let i = 0; i < 22; i++) {
      const h = 28 + (i % 5) * 12;
      const b = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(18, h, 18)), towerMat);
      b.position.set(125 + (i % 3) * 26, h / 2, -210 + i * 20);
      group.add(b);
    }
  } else {
    // FORTALEZA: Esplanada ampla + Av. Alberto Craveiro + Coqueiros e espigões da Beira-Mar ao longe
    const palmGeo = bag.trackGeo(new THREE.DodecahedronGeometry(5.2, 0));
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const p = new THREE.Mesh(palmGeo, treeMat);
      p.position.set(Math.cos(a) * 108, 5.5, Math.sin(a) * 118);
      group.add(p);
    }
    for (let i = 0; i < 20; i++) {
      const h = 32 + (i % 4) * 12;
      const b = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(18, h, 18)), towerMat);
      b.position.set(-220 + i * 24, h / 2, -235);
      group.add(b);
    }
  }

  return group;
}

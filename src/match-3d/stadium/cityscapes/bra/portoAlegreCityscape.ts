import * as THREE from 'three';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';

export type PortoAlegreVariant = 'ORLA_GUAIBA' | 'HUMAITA';

/**
 * Cenário urbano modular de Porto Alegre para voo de drone (0 custo durante os 90 min):
 * - ORLA_GUAIBA: Espelho d'água dourado/rubro do Lago Guaíba + Parque Marinha do Brasil + Av. Padre Cacique
 * - HUMAITA: Planície Norte de POA + Freeway BR-290 iluminada + horizonte da Ponte do Guaíba
 */
export function buildPortoAlegreCityscape(
  bag: StadiumResourceBag,
  variant: PortoAlegreVariant,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Cityscape_POA_${variant}`;

  const groundMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#102018', roughness: 0.94 }));
  const ground = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(940, 940)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.36;
  group.add(ground);

  const buildingMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.65 }));
  const roadMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.85 }));
  const treeMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.9 }));
  const warmGlowMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FB923C' }));

  if (variant === 'ORLA_GUAIBA') {
    // Lago Guaíba imenso a Oeste (-X) refletindo o entardecer gaúcho!
    const guaibaMat = bag.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1E3A5F',
        emissive: '#7C2D12',
        emissiveIntensity: 0.25,
        roughness: 0.14,
        metalness: 0.78,
      }),
    );
    const guaiba = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(360, 0.25, 920)), guaibaMat);
    guaiba.position.set(-265, -0.22, 0);
    group.add(guaiba);

    // Reflexo alaranjado do pôr do sol na lâmina d'água
    const sunsetStrip = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(28, 0.28, 420)), warmGlowMat);
    sunsetStrip.position.set(-195, -0.18, 0);
    group.add(sunsetStrip);

    // Parque Marinha do Brasil & Orla arborizada
    const treeGeo = bag.trackGeo(new THREE.DodecahedronGeometry(6, 0));
    for (let z = -220; z <= 220; z += 24) {
      const t = new THREE.Mesh(treeGeo, treeMat);
      t.position.set(-76, 3.8, z);
      group.add(t);
    }

    // Skyline do Centro Histórico / Praia de Belas a Leste/Norte
    for (let i = 0; i < 22; i++) {
      const h = 30 + (i % 5) * 12;
      const b = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(18, h, 18)), buildingMat);
      b.position.set(118 + (i % 3) * 28, h / 2, -210 + i * 20);
      group.add(b);
    }
  } else {
    // HUMAITÁ: Freeway BR-290 + Viadutos iluminados ao redor da Arena do Grêmio
    const br290 = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(720, 0.3, 24)), roadMat);
    br290.position.set(0, -0.2, -124);
    group.add(br290);

    const lampGeo = bag.trackGeo(new THREE.BoxGeometry(1.5, 0.6, 1.5));
    for (let x = -280; x <= 280; x += 24) {
      const l = new THREE.Mesh(lampGeo, warmGlowMat);
      l.position.set(x, 4.2, -124);
      group.add(l);
    }

    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = 168 + (i % 3) * 32;
      const h = 20 + (i % 4) * 10;
      const b = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(18, h, 18)), buildingMat);
      b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
      group.add(b);
    }
  }

  return group;
}

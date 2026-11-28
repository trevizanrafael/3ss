import * as THREE from 'three';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';

export type SalvadorCityVariant = 'FONTE_NOVA' | 'BARRADAO';

/**
 * Cenário urbano modular de Salvador para voo de drone (0 custo durante os 90 min):
 * - FONTE_NOVA: Espelho d'água do Dique do Tororó na abertura Sul (+Z) + Esculturas iluminadas dos Orixás + Ladeira da Fonte!
 * - BARRADAO: Vale verdejante de Canabrava, encostas tropicais e horizonte soteropolitano
 */
export function buildSalvadorCityscape(
  bag: StadiumResourceBag,
  variant: SalvadorCityVariant,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Cityscape_Salvador_${variant}`;

  const groundMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#112418', roughness: 0.94 }));
  const ground = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(920, 920)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.36;
  group.add(ground);

  const treeMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.88 }));
  const warmHouseMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.82 }));
  const towerMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.65 }));

  if (variant === 'FONTE_NOVA') {
    // DIQUE DO TORORÓ diretamente na abertura Sul (+Z) da Ferradura da Fonte Nova!
    const diqueMat = bag.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#0369A1',
        emissive: '#0C4A6E',
        emissiveIntensity: 0.25,
        roughness: 0.14,
        metalness: 0.76,
      }),
    );
    const dique = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(190, 0.28, 260)), diqueMat);
    dique.position.set(0, -0.2, 205);
    group.add(dique);

    // As 8 Esculturas Monumentais Iluminadas dos Orixás (Tatti Moreno) flutuando sobre o Dique!
    const orixaMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FFFBEB' }));
    const pedestalMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.3 }));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ox = Math.cos(a) * 32;
      const oz = 165 + Math.sin(a) * 36;
      const ped = new THREE.Mesh(bag.trackGeo(new THREE.CylinderGeometry(2.4, 2.8, 0.8, 10)), pedestalMat);
      ped.position.set(ox, 0.2, oz);
      const statue = new THREE.Mesh(bag.trackGeo(new THREE.ConeGeometry(1.5, 7.2, 6)), orixaMat);
      statue.position.set(ox, 4.0, oz);
      group.add(ped, statue);
    }

    // Chafariz central luminoso do Dique
    const fountain = new THREE.Mesh(bag.trackGeo(new THREE.CylinderGeometry(0.6, 2.2, 13, 8)), orixaMat);
    fountain.position.set(0, 6.5, 165);
    group.add(fountain);

    // Encostas coloridas de Nazaré e Brotas cercando o vale do Dique
    for (const sx of [-1, 1]) {
      for (let z = -120; z <= 280; z += 34) {
        const h = 18 + (Math.abs(z) % 3) * 12;
        const b = new THREE.Mesh(
          bag.trackGeo(new THREE.BoxGeometry(20, h, 20)),
          z % 68 === 0 ? warmHouseMat : towerMat,
        );
        b.position.set(sx * (122 + (Math.abs(z) % 2) * 24), h / 2, z);
        group.add(b);
      }
    }
  } else {
    // BARRADÃO: Encostas verdes de Canabrava + Mata Atlântica tropical + Prédios ao horizonte
    const hillMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.94 }));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const hill = new THREE.Mesh(bag.trackGeo(new THREE.DodecahedronGeometry(42, 1)), hillMat);
      hill.position.set(Math.cos(a) * 165, 8, Math.sin(a) * 175);
      group.add(hill);
    }

    const palmGeo = bag.trackGeo(new THREE.DodecahedronGeometry(6.5, 0));
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = 88 + (i % 3) * 24;
      const p = new THREE.Mesh(palmGeo, treeMat);
      p.position.set(Math.cos(a) * r, 4.5, Math.sin(a) * r);
      group.add(p);
    }
  }

  return group;
}

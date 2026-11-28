import * as THREE from 'three';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';

export type SulCityVariant = 'CURITIBA' | 'CHAPECO' | 'SERRA_GAUCHA';

/**
 * Cenário urbano modular da Região Sul para voo de drone (0 custo durante os 90 min):
 * - Pinheiros-do-Paraná (Araucárias de copa chata em taça) em todas as variantes!
 * - CURITIBA: Eixo estrutural de torres do Água Verde / Alto da Glória + canaleta expressa BRT
 * - CHAPECO: Colinas verdes suaves do Oeste Catarinense + casario regional
 * - SERRA_GAUCHA: Montanhas frias cobertas por araucárias e bruma em Caxias do Sul
 */
export function buildSulCityscape(bag: StadiumResourceBag, variant: SulCityVariant): THREE.Group {
  const group = new THREE.Group();
  group.name = `Cityscape_Sul_${variant}`;

  const groundMat = bag.trackMat(
    new THREE.MeshStandardMaterial({
      color: variant === 'SERRA_GAUCHA' ? '#0F1E1B' : '#102317',
      roughness: 0.94,
    }),
  );
  const ground = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(920, 920)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.36;
  group.add(ground);

  const trunkMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#451A03', roughness: 0.9 }));
  const pineMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#064E3B', roughness: 0.88 }));
  const trunkGeo = bag.trackGeo(new THREE.CylinderGeometry(0.45, 0.65, 13, 6));
  const crownGeo = bag.trackGeo(new THREE.CylinderGeometry(7.2, 1.8, 2.2, 8));

  const addAraucaria = (x: number, z: number, scale = 1) => {
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.scale.setScalar(scale);
    trunk.position.set(x, 6.5 * scale, z);
    const crown = new THREE.Mesh(crownGeo, pineMat);
    crown.scale.setScalar(scale);
    crown.position.set(x, 13.2 * scale, z);
    group.add(trunk, crown);
  };

  const buildingMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.65 }));

  if (variant === 'CURITIBA') {
    // Canaleta exclusiva vermelha do Biarticulado BRT de Curitiba!
    const brtMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#7F1D1D', roughness: 0.8 }));
    const canaleta = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(620, 0.25, 10)), brtMat);
    canaleta.position.set(0, -0.22, -104);
    group.add(canaleta);

    for (let gx = -210; gx <= 210; gx += 42) {
      for (let gz = -210; gz <= 210; gz += 44) {
        if (Math.abs(gx) < 88 && Math.abs(gz) < 98) continue;
        if ((gx + gz) % 3 === 0) {
          addAraucaria(gx, gz, 1.05);
        } else {
          const h = 26 + ((Math.abs(gx * 5 + gz) % 5) * 12);
          const b = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(17, h, 17)), buildingMat);
          b.position.set(gx, h / 2, gz);
          group.add(b);
        }
      }
    }
  } else {
    // CHAPECO ou SERRA_GAUCHA: Colinas verdes + Bosques de Araucárias + Prédios baixos/médios
    const hillMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#0D261A', roughness: 0.96 }));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const hill = new THREE.Mesh(bag.trackGeo(new THREE.ConeGeometry(88, 44, 7)), hillMat);
      hill.position.set(Math.cos(a) * 270, 20, Math.sin(a) * 270);
      group.add(hill);
    }

    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const r = 102 + (i % 4) * 28;
      addAraucaria(Math.cos(a) * r, Math.sin(a) * r, 0.95 + (i % 3) * 0.2);
    }

    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const h = 14 + (i % 4) * 8;
      const b = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(16, h, 16)), buildingMat);
      b.position.set(Math.cos(a) * 145, h / 2, Math.sin(a) * 145);
      group.add(b);
    }
  }

  return group;
}

import * as THREE from 'three';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';

export type BeloHorizonteVariant = 'PAMPULHA' | 'MRV' | 'HORTO';

/**
 * Cenário urbano modular de Belo Horizonte para voo de drone (0 custo durante a partida):
 * - PAMPULHA: Espelho d'água da Lagoa da Pampulha + Igrejinha de Niemeyer + Serra do Curral ao fundo
 * - MRV: Colina elevada do bairro Califórnia + Via Expressa iluminada + reserva ecológica
 * - HORTO: Ruas íngremes e prédios colados ao Estádio Independência no bairro Horto
 */
export function buildBeloHorizonteCityscape(
  bag: StadiumResourceBag,
  variant: BeloHorizonteVariant,
): THREE.Group {
  const group = new THREE.Group();
  group.name = `Cityscape_BH_${variant}`;

  const groundMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#111C16', roughness: 0.94 }));
  const ground = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(920, 920)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.36;
  group.add(ground);

  // Serra do Curral — Cordilheira montanhosa icônica fechando o horizonte Sul (+Z) de BH!
  const ridgeMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#0B1320', roughness: 0.96 }));
  for (let i = 0; i < 9; i++) {
    const peak = new THREE.Mesh(
      bag.trackGeo(new THREE.ConeGeometry(78 + (i % 3) * 18, 68 + (i % 4) * 16, 7)),
      ridgeMat,
    );
    peak.position.set(-280 + i * 72, 30, 290 + (i % 2) * 28);
    group.add(peak);
  }

  const buildingMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.68 }));
  const warmLightMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FDE68A' }));
  const treeMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.9 }));

  if (variant === 'PAMPULHA') {
    // Lagoa da Pampulha ao Norte/Noroeste (-Z)
    const lakeMat = bag.trackMat(
      new THREE.MeshStandardMaterial({ color: '#0C4A6E', roughness: 0.16, metalness: 0.72 }),
    );
    const lake = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(460, 0.25, 190)), lakeMat);
    lake.position.set(-20, -0.22, -195);
    group.add(lake);

    // Igrejinha da Pampulha (Abóbadas parabólicas brancas de Oscar Niemeyer + Torre sineira!)
    const niemeyerWhite = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.35 }));
    const blueTileMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#38BDF8' }));
    for (const [vx, vw, vh] of [
      [-58, 16, 8.5],
      [-43, 11, 6.2],
      [-33, 8, 5.0],
    ] as const) {
      const vault = new THREE.Mesh(
        bag.trackGeo(new THREE.CylinderGeometry(vw * 0.5, vw * 0.5, 14, 16, 1, false, 0, Math.PI)),
        niemeyerWhite,
      );
      vault.rotation.x = Math.PI / 2;
      vault.scale.y = vh / (vw * 0.5);
      vault.position.set(vx, 0, -108);
      group.add(vault);
    }
    const bellTower = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(2.2, 14, 2.2)), niemeyerWhite);
    bellTower.position.set(-69, 7, -104);
    const panelPortinari = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(13, 5, 0.4)), blueTileMat);
    panelPortinari.position.set(-58, 2.6, -100.8);
    group.add(bellTower, panelPortinari);

    // Jardins de Burle Marx / Orla arborizada
    const treeGeo = bag.trackGeo(new THREE.DodecahedronGeometry(5.5, 0));
    for (let x = -180; x <= 160; x += 26) {
      const t = new THREE.Mesh(treeGeo, treeMat);
      t.position.set(x, 3.5, -96);
      group.add(t);
    }
  } else if (variant === 'MRV') {
    // Via Expressa de BH passando abaixo da esplanada elevada + Mata preservada
    const highwayMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.85 }));
    const viaExpressa = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(620, 0.3, 24)), highwayMat);
    viaExpressa.position.set(0, -0.2, -118);
    group.add(viaExpressa);

    const lampGeo = bag.trackGeo(new THREE.BoxGeometry(1.6, 0.6, 1.0));
    for (let x = -260; x <= 260; x += 22) {
      const l = new THREE.Mesh(lampGeo, warmLightMat);
      l.position.set(x, 3.2, -118);
      group.add(l);
    }

    const forestGeo = bag.trackGeo(new THREE.DodecahedronGeometry(8, 0));
    for (let i = 0; i < 30; i++) {
      const f = new THREE.Mesh(forestGeo, treeMat);
      f.position.set(-155 + (i % 6) * 20, 4.5, 95 + Math.floor(i / 6) * 18);
      group.add(f);
    }
  } else {
    // HORTO: Bairro denso colado ao Independência
    for (let gx = -180; gx <= 180; gx += 34) {
      for (let gz = -180; gz <= 180; gz += 36) {
        if (Math.abs(gx) < 82 && Math.abs(gz) < 92) continue;
        const h = 14 + ((Math.abs(gx + gz) % 4) * 9);
        const b = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(16, h, 16)), buildingMat);
        b.position.set(gx, h / 2, gz);
        group.add(b);
      }
    }
  }

  return group;
}

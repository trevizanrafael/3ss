import * as THREE from 'three';
import { StadiumResourceBag } from '../shared/stadiumDisposer';

/**
 * Paisagem Urbana Autêntica de Santos (SP) ao redor da Vila Belmiro (Visível no Voo de Drone!):
 * 1. Bairro residencial da Vila Belmiro (casas e sobrados geminados com telhado cerâmico colados no estádio)
 * 2. Canal de Santos (Av. arborizada com canal de concreto de Saturnino de Brito + pontes)
 * 3. Orla da Praia de Santos + Jardim da Orla + Paredão de Prédios (incluindo os famosos "prédios tortos"!) + Oceano
 * 4. Morro do Monte Serrat coberto de Mata Atlântica com Santuário iluminado no topo
 * 5. Porto de Santos com navio cargueiro e guindastes portuários (portêineres vermelhos)
 */
export function buildSantosCityscape(bag: StadiumResourceBag): THREE.Group {
  const city = new THREE.Group();

  // 1. Base Terrestre da Ilha de Santos + Ruas do Quarteirão da Vila Belmiro
  const landGeo = bag.trackGeo(new THREE.PlaneGeometry(760, 760));
  const landMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#141A24', roughness: 0.95 }));
  const land = new THREE.Mesh(landGeo, landMat);
  land.rotation.x = -Math.PI / 2;
  land.position.y = -0.08;
  city.add(land);

  // Malha de ruas ao redor do quarteirão (Princesa Isabel, Tiradentes, Dom Pedro I, José de Alencar)
  const roadMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1E2533', roughness: 0.88 }));
  const streetLampMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FDE68A' }));

  for (const rz of [-78, 78, -128, 132]) {
    const rd = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(380, 9.5)), roadMat);
    rd.rotation.x = -Math.PI / 2;
    rd.position.set(0, -0.04, rz);
    city.add(rd);
  }
  for (const rx of [-62, 62, -118]) {
    const rd = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(9.5, 420)), roadMat);
    rd.rotation.x = -Math.PI / 2;
    rd.position.set(rx, -0.04, 0);
    city.add(rd);
  }

  // 2. Famoso CANAL DE SANTOS (Eixo Norte-Sul em x = +94 com muretas, água e pontes!)
  const canalAvenue = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(24, 480)), roadMat);
  canalAvenue.rotation.x = -Math.PI / 2;
  canalAvenue.position.set(94, -0.04, 20);
  city.add(canalAvenue);

  const canalWaterMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#0EA5E9', roughness: 0.22, metalness: 0.55 }),
  );
  const canalWallMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.7 }));
  const canalWater = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(6.2, 480)), canalWaterMat);
  canalWater.rotation.x = -Math.PI / 2;
  canalWater.position.set(94, -0.01, 20);
  city.add(canalWater);

  for (const side of [-3.4, 3.4]) {
    const cWall = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(0.55, 0.7, 480)), canalWallMat);
    cWall.position.set(94 + side, 0.3, 20);
    city.add(cWall);
  }
  const bridgeGeo = bag.trackGeo(new THREE.BoxGeometry(9.5, 0.45, 7.5));
  for (const bz of [-78, 0, 78, 155]) {
    const bridge = new THREE.Mesh(bridgeGeo, canalWallMat);
    bridge.position.set(94, 0.35, bz);
    city.add(bridge);
  }

  // 3. CASAS E SOBRADOS DO BAIRRO VILA BELMIRO (InstancedMesh leve = 2 Draw Calls!)
  const houseSpots: { x: number; z: number; w: number; h: number; d: number; col: string }[] = [];
  const wallPalette = ['#F1F5F9', '#E2E8F0', '#FEF3C7', '#FDE68A', '#CBD5E1', '#F8FAFC'];
  let seed = 1912; // Ano de fundação do Santos FC!
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let gx = -165; gx <= 165; gx += 13.5) {
    for (let gz = -175; gz <= 175; gz += 12.5) {
      // Deixa livre o quarteirão da Vila Belmiro, as ruas e o Canal!
      if (Math.abs(gx) < 67 && Math.abs(gz) < 84) continue;
      if (Math.abs(gx - 94) < 16) continue;
      if (Math.abs(Math.abs(gz) - 78) < 6.5 || Math.abs(Math.abs(gz) - 130) < 6.5) continue;
      if (Math.abs(gx + 62) < 6.5 || Math.abs(gx - 62) < 6.5 || Math.abs(gx + 118) < 6.5) continue;
      // Deixa livre a base do Monte Serrat e do Porto
      if (gx < -122 && gz < -45) continue;
      if (gx > 125 && gz < -40) continue;

      const isSobrado = rand() > 0.32;
      const h = isSobrado ? 5.6 + rand() * 3.4 : 3.4 + rand() * 1.5;
      const w = 7.2 + rand() * 3.2;
      const d = 7.8 + rand() * 2.8;
      const col = wallPalette[Math.floor(rand() * wallPalette.length)];
      houseSpots.push({
        x: gx + (rand() - 0.5) * 1.8,
        z: gz + (rand() - 0.5) * 1.8,
        w,
        h,
        d,
        col,
      });
    }
  }

  const unitBox = bag.trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const houseBodyMat = bag.trackMat(new THREE.MeshLambertMaterial({ color: '#FFFFFF' }));
  const roofClayMat = bag.trackMat(new THREE.MeshLambertMaterial({ color: '#9A3412' }));
  const housesInst = new THREE.InstancedMesh(unitBox, houseBodyMat, houseSpots.length);
  const roofsInst = new THREE.InstancedMesh(unitBox, roofClayMat, houseSpots.length);

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  houseSpots.forEach((hs, idx) => {
    dummy.position.set(hs.x, hs.h / 2, hs.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(hs.w, hs.h, hs.d);
    dummy.updateMatrix();
    housesInst.setMatrixAt(idx, dummy.matrix);
    housesInst.setColorAt(idx, tmpColor.set(hs.col));

    dummy.position.set(hs.x, hs.h + 0.55, hs.z);
    dummy.scale.set(hs.w + 0.5, 1.1, hs.d + 0.5);
    dummy.updateMatrix();
    roofsInst.setMatrixAt(idx, dummy.matrix);
  });
  housesInst.instanceMatrix.needsUpdate = true;
  if (housesInst.instanceColor) housesInst.instanceColor.needsUpdate = true;
  roofsInst.instanceMatrix.needsUpdate = true;
  city.add(housesInst, roofsInst);

  // Árvores das calçadas e do Canal + Postes de luz quente do bairro
  const treePositions: { x: number; y: number; z: number; s: number }[] = [];
  for (let z = -150; z <= 170; z += 18) {
    treePositions.push({ x: 84.5, y: 3.2, z, s: 2.4 });
    treePositions.push({ x: 103.5, y: 3.2, z, s: 2.4 });
    if (Math.abs(z) < 75) {
      treePositions.push({ x: -57.5, y: 2.8, z, s: 2.0 });
      treePositions.push({ x: 57.5, y: 2.8, z, s: 2.0 });
    }
  }
  const foliageGeo = bag.trackGeo(new THREE.DodecahedronGeometry(1.4, 0));
  const foliageMat = bag.trackMat(new THREE.MeshLambertMaterial({ color: '#166534' }));
  const treesInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treePositions.length);
  treePositions.forEach((tp, idx) => {
    dummy.position.set(tp.x, tp.y, tp.z);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.setScalar(tp.s * 0.65);
    dummy.updateMatrix();
    treesInst.setMatrixAt(idx, dummy.matrix);
  });
  treesInst.instanceMatrix.needsUpdate = true;
  city.add(treesInst);

  // Pontos de luz alaranjados nas ruas da Vila
  const lampGeo = bag.trackGeo(new THREE.SphereGeometry(0.42, 6, 6));
  const lampCoords: [number, number][] = [];
  for (let s = -70; s <= 70; s += 20) {
    lampCoords.push([-59, s], [59, s], [s, -75], [s, 75]);
  }
  const lampsInst = new THREE.InstancedMesh(lampGeo, streetLampMat, lampCoords.length);
  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 5.2, lz);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lampsInst.setMatrixAt(i, dummy.matrix);
  });
  lampsInst.instanceMatrix.needsUpdate = true;
  city.add(lampsInst);

  // 4. ORLA DA PRAIA DE SANTOS + JARDIM DA ORLA + FAMOSOS "PRÉDIOS TORTOS" + OCEANO ATLÂNTICO (+Z)
  const gardenStrip = new THREE.Mesh(
    bag.trackGeo(new THREE.PlaneGeometry(720, 18)),
    bag.trackMat(new THREE.MeshLambertMaterial({ color: '#15803D' })),
  );
  gardenStrip.rotation.x = -Math.PI / 2;
  gardenStrip.position.set(0, -0.02, 218);
  city.add(gardenStrip);

  const sandStrip = new THREE.Mesh(
    bag.trackGeo(new THREE.PlaneGeometry(720, 26)),
    bag.trackMat(new THREE.MeshLambertMaterial({ color: '#D6C39A' })),
  );
  sandStrip.rotation.x = -Math.PI / 2;
  sandStrip.position.set(0, -0.03, 240);
  city.add(sandStrip);

  const ocean = new THREE.Mesh(
    bag.trackGeo(new THREE.PlaneGeometry(760, 220)),
    bag.trackMat(
      new THREE.MeshStandardMaterial({ color: '#0C4A6E', roughness: 0.25, metalness: 0.65 }),
    ),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, -0.05, 355);
  city.add(ocean);

  // Muralha de Edifícios da Orla de Santos (alguns com a célebre inclinação sutil dos "prédios tortos"!)
  const towerMat = bag.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E2E8F0',
      roughness: 0.55,
      emissive: '#1E293B',
      emissiveIntensity: 0.45,
    }),
  );
  const towerCount = 34;
  const towersInst = new THREE.InstancedMesh(unitBox, towerMat, towerCount);
  for (let i = 0; i < towerCount; i++) {
    const tx = -235 + i * 14.2;
    const tz = 198 + (i % 2) * 6.5;
    const th = 34 + ((i * 17) % 24);
    // Inclinação sutil característica (~1.8° a 2.4°) em alguns prédios históricos da orla!
    const classicLean = i % 4 === 1 ? 0.036 : i % 5 === 2 ? -0.032 : 0;
    dummy.position.set(tx, th / 2, tz);
    dummy.rotation.set(0, 0, classicLean);
    dummy.scale.set(9.8, th, 10.5);
    dummy.updateMatrix();
    towersInst.setMatrixAt(i, dummy.matrix);
    towersInst.setColorAt(i, tmpColor.set(i % 3 === 0 ? '#F8FAFC' : i % 3 === 1 ? '#CBD5E1' : '#FDE68A'));
  }
  towersInst.instanceMatrix.needsUpdate = true;
  if (towersInst.instanceColor) towersInst.instanceColor.needsUpdate = true;
  city.add(towersInst);

  // 5. MORRO DO MONTE SERRAT (Noroeste: Mata Atlântica + Bonde + Santuário Branco iluminado no topo!)
  const hillMat = bag.trackMat(new THREE.MeshLambertMaterial({ color: '#14532D' }));
  const mainHill = new THREE.Mesh(bag.trackGeo(new THREE.ConeGeometry(68, 56, 9)), hillMat);
  mainHill.position.set(-168, 27, -108);
  const subHill = new THREE.Mesh(bag.trackGeo(new THREE.ConeGeometry(52, 40, 8)), hillMat);
  subHill.position.set(-185, 19, -45);
  city.add(mainHill, subHill);

  const sanctuaryMat = bag.trackMat(
    new THREE.MeshBasicMaterial({ color: '#FEF9C3' }),
  );
  const sanctuary = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(9.5, 6.5, 7.5)), sanctuaryMat);
  sanctuary.position.set(-168, 56.5, -108);
  const crossTower = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(2.2, 6.0, 2.2)), sanctuaryMat);
  crossTower.position.set(-168, 61.5, -108);
  city.add(sanctuary, crossTower);

  // 6. PORTO DE SANTOS (Nordeste: Canal do Estuário + Navio Porta-Contêineres + Guindastes Portêineres!)
  const estuary = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(180, 220)), canalWaterMat);
  estuary.rotation.x = -Math.PI / 2;
  estuary.position.set(205, -0.03, -125);
  city.add(estuary);

  const craneMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.45 }));
  for (let c = 0; c < 4; c++) {
    const cz = -165 + c * 32;
    const leg = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(3.2, 32, 3.2)), craneMat);
    leg.position.set(148, 16, cz);
    const boom = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(34, 2.2, 2.4)), craneMat);
    boom.position.set(160, 30.5, cz);
    city.add(leg, boom);
  }

  const hull = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(18, 7.5, 86)),
    bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1E3A8A', roughness: 0.6 })),
  );
  hull.position.set(178, 3.6, -118);
  const containers = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(15, 6.5, 62)),
    bag.trackMat(new THREE.MeshLambertMaterial({ color: '#EA580C' })),
  );
  containers.position.set(178, 10.2, -118);
  city.add(hull, containers);

  return city;
}

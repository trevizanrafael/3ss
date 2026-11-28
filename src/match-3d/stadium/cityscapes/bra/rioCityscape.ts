import * as THREE from 'three';
import { StadiumResourceBag } from '../../shared/stadiumDisposer';

export type RioZoneVariant = 'MARACANA' | 'SAO_JANUARIO' | 'NILTON_SANTOS';

/**
 * Paisagem Urbana do Rio de Janeiro (Zona Norte / Tijuca / São Cristóvão / Engenho de Dentro):
 * - Maciço da Tijuca + Morro do Corcovado coroado pelo CRISTO REDENTOR iluminado ao horizonte Sul (+Z)
 * - Baía de Guanabara + Pão de Açúcar a Leste
 * - Linha férrea da SuperVia / Radial Oeste + Maracanãzinho (no Maracanã) ou Colina da Barreira (em São Januário)
 */
export function buildRioCityscape(bag: StadiumResourceBag, variant: RioZoneVariant): THREE.Group {
  const city = new THREE.Group();

  const ground = new THREE.Mesh(
    bag.trackGeo(new THREE.PlaneGeometry(820, 820)),
    bag.trackMat(new THREE.MeshStandardMaterial({ color: '#131922', roughness: 0.95 })),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  city.add(ground);

  // 1. MACIÇO DA TIJUCA + CORCOVADO COM O CRISTO REDENTOR DE BRAÇOS ABERTOS (+Z = Sul!)
  const forestMat = bag.trackMat(new THREE.MeshLambertMaterial({ color: '#14532D' }));
  const corcovado = new THREE.Mesh(bag.trackGeo(new THREE.ConeGeometry(72, 92, 9)), forestMat);
  corcovado.position.set(-45, 45, 255);
  const ridge1 = new THREE.Mesh(bag.trackGeo(new THREE.ConeGeometry(95, 68, 8)), forestMat);
  ridge1.position.set(-145, 33, 240);
  const ridge2 = new THREE.Mesh(bag.trackGeo(new THREE.ConeGeometry(80, 56, 8)), forestMat);
  ridge2.position.set(65, 27, 265);
  city.add(corcovado, ridge1, ridge2);

  // Estátua iluminada do Cristo Redentor no topo do Corcovado!
  const christMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FEF9C3' }));
  const pedestal = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(5.5, 4.5, 5.5)), christMat);
  pedestal.position.set(-45, 92.5, 255);
  const body = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(3.4, 14.5, 2.8)), christMat);
  body.position.set(-45, 101.5, 255);
  const arms = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(13.5, 2.4, 2.2)), christMat);
  arms.position.set(-45, 105.2, 255);
  city.add(pedestal, body, arms);

  // 2. BAÍA DE GUANABARA + PÃO DE AÇÚCAR (Sudeste)
  const bayMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#0C4A6E', roughness: 0.25, metalness: 0.6 }),
  );
  const bay = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(240, 520)), bayMat);
  bay.rotation.x = -Math.PI / 2;
  bay.position.set(255, -0.04, 40);
  const sugarLoaf = new THREE.Mesh(
    bag.trackGeo(new THREE.ConeGeometry(42, 62, 8)),
    bag.trackMat(new THREE.MeshLambertMaterial({ color: '#334155' })),
  );
  sugarLoaf.position.set(215, 30, 195);
  city.add(bay, sugarLoaf);

  // 3. EIXO FERROVIÁRIO SUPERVIA / RADIAL OESTE
  const roadMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85 }));
  const railLine = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(18, 620)), roadMat);
  railLine.rotation.x = -Math.PI / 2;
  railLine.position.set(-92, -0.04, 0);
  city.add(railLine);

  // Maracanãzinho (cúpula circular branca icônica ao lado do Maracanã!)
  if (variant === 'MARACANA') {
    const domeWall = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(28, 30, 12, 24)),
      bag.trackMat(new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.6 })),
    );
    domeWall.position.set(-108, 6, 48);
    const domeCap = new THREE.Mesh(
      bag.trackGeo(new THREE.ConeGeometry(30, 6.5, 24)),
      bag.trackMat(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.4 })),
    );
    domeCap.position.set(-108, 15.2, 48);
    city.add(domeWall, domeCap);
  }

  // Colina da Barreira / Casario colorido de encosta em São Januário!
  const unitBox = bag.trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const bldgMat = bag.trackMat(new THREE.MeshLambertMaterial({ color: '#FFFFFF' }));
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  const bldgs: { x: number; y: number; z: number; w: number; h: number; d: number; c: string }[] = [];
  let seed = variant === 'MARACANA' ? 1950 : variant === 'SAO_JANUARIO' ? 1927 : 2007;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const clearanceR = variant === 'MARACANA' ? 92 : variant === 'NILTON_SANTOS' ? 88 : 74;
  for (let gx = -185; gx <= 175; gx += 16) {
    for (let gz = -185; gz <= 185; gz += 16) {
      if (Math.hypot(gx, gz) < clearanceR) continue;
      if (Math.abs(gx + 92) < 13) continue;
      if (variant === 'MARACANA' && Math.hypot(gx + 108, gz - 48) < 36) continue;

      const isTijucaApt = variant === 'MARACANA';
      const h = isTijucaApt ? 16 + rand() * 24 : 5 + rand() * 9;
      const w = isTijucaApt ? 10 + rand() * 4 : 7 + rand() * 4;
      const d = isTijucaApt ? 10 + rand() * 4 : 7 + rand() * 4;
      const palette =
        variant === 'SAO_JANUARIO'
          ? ['#F8FAFC', '#FDE68A', '#FCA5A5', '#CBD5E1', '#FED7AA']
          : ['#E2E8F0', '#CBD5E1', '#F8FAFC', '#FEF3C7'];
      bldgs.push({
        x: gx + (rand() - 0.5) * 2.5,
        y: h / 2,
        z: gz + (rand() - 0.5) * 2.5,
        w,
        h,
        d,
        c: palette[Math.floor(rand() * palette.length)],
      });
    }
  }

  const inst = new THREE.InstancedMesh(unitBox, bldgMat, bldgs.length);
  bldgs.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, col.set(b.c));
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  city.add(inst);

  return city;
}

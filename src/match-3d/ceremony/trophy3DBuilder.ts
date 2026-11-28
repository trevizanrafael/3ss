import * as THREE from 'three';
import { ClubData } from '../../data/clubs/types';
import { AnyCompetitionId, CompetitionTheme } from '../../data/world/competitionThemes';
import { StadiumResourceBag } from '../stadium/shared/stadiumDisposer';

function createArchBannerTexture(
  compTitle: string,
  clubName: string,
  accentHex: string,
  secondaryHex: string,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 256;
  const ctx = cv.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#090B10');
  grad.addColorStop(0.5, '#131722');
  grad.addColorStop(1, '#090B10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 1024, 18);
  ctx.fillRect(0, 238, 1024, 18);

  ctx.fillStyle = secondaryHex;
  ctx.fillRect(0, 18, 1024, 6);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FACC15';
  ctx.font = '800 36px "Barlow Condensed", sans-serif';
  ctx.fillText(`★ CAMPEÃO • ${compTitle} ★`, 512, 82);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 72px "Barlow Condensed", sans-serif';
  ctx.fillText(clubName.toUpperCase(), 512, 165);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Constrói a Taça 3D Esculpida autêntica conforme a competição!
 * Origem local (0, 0, 0) fica na base da taça (altura total ~0.78m a 0.92m).
 */
export function buildCompetitionTrophy3D(
  bag: StadiumResourceBag,
  competitionId: AnyCompetitionId,
  accentHex: string,
): THREE.Group {
  const trophy = new THREE.Group();

  const silverMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#F1F5F9', metalness: 0.88, roughness: 0.16 }),
  );
  const goldMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#FACC15', metalness: 0.86, roughness: 0.18 }),
  );
  const woodMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#451A03', metalness: 0.15, roughness: 0.58 }),
  );
  const malachiteMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#16A34A', metalness: 0.35, roughness: 0.28 }),
  );
  const ribbonMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.5 }),
  );

  if (competitionId === 'LIBERTADORES') {
    // TAÇA CONMEBOL LIBERTADORES: Base de madeira escura c/ plaquinhas de prata + coluna + globo + bonequinho no topo!
    const baseStep1 = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(0.19, 0.22, 0.08, 24)),
      woodMat,
    );
    baseStep1.position.y = 0.04;
    const basePedestal = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(0.155, 0.185, 0.28, 24)),
      woodMat,
    );
    basePedestal.position.y = 0.22;
    trophy.add(baseStep1, basePedestal);

    // Plaquinhas prateadas históricas ao redor do pedestal de madeira
    const plaqueGeo = bag.trackGeo(new THREE.BoxGeometry(0.042, 0.028, 0.01));
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const rad = 0.172 - r * 0.008;
        const p = new THREE.Mesh(plaqueGeo, silverMat);
        p.position.set(Math.sin(a) * rad, 0.13 + r * 0.075, Math.cos(a) * rad);
        p.rotation.y = a;
        trophy.add(p);
      }
    }

    const neck = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(0.07, 0.13, 0.18, 20)),
      silverMat,
    );
    neck.position.y = 0.45;
    const globe = new THREE.Mesh(bag.trackGeo(new THREE.SphereGeometry(0.145, 24, 18)), silverMat);
    globe.position.y = 0.65;
    const goldBand = new THREE.Mesh(
      bag.trackGeo(new THREE.TorusGeometry(0.147, 0.012, 10, 28)),
      goldMat,
    );
    goldBand.rotation.x = Math.PI / 2;
    goldBand.position.y = 0.65;

    // Alças laterais + Jogadorzinho no topo da Libertadores
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(
        bag.trackGeo(new THREE.TorusGeometry(0.085, 0.012, 8, 18, Math.PI)),
        silverMat,
      );
      ear.position.set(0, 0.64, s * 0.13);
      ear.rotation.y = s === 1 ? Math.PI / 2 : -Math.PI / 2;
      trophy.add(ear);
    }

    const topPlayer = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(0.018, 0.025, 0.13, 8)),
      goldMat,
    );
    topPlayer.position.y = 0.86;
    const topHead = new THREE.Mesh(bag.trackGeo(new THREE.SphereGeometry(0.024, 10, 10)), goldMat);
    topHead.position.y = 0.94;
    trophy.add(neck, globe, goldBand, topPlayer, topHead);
    return trophy;
  }

  if (competitionId === 'CHAMPIONS_LEAGUE') {
    // TAÇA DA CHAMPIONS LEAGUE ("ORELHUDA")
    const base = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.1, 24)),
      silverMat,
    );
    base.position.y = 0.05;
    const body = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(0.19, 0.11, 0.48, 28)),
      silverMat,
    );
    body.position.y = 0.34;
    const rim = new THREE.Mesh(
      bag.trackGeo(new THREE.TorusGeometry(0.19, 0.016, 10, 28)),
      silverMat,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.58;

    // As duas grandes "Orelhas" curvas icônicas subindo acima da borda!
    for (const s of [-1, 1]) {
      const bigEar = new THREE.Mesh(
        bag.trackGeo(new THREE.TorusGeometry(0.16, 0.018, 10, 24, Math.PI * 1.15)),
        silverMat,
      );
      bigEar.position.set(0, 0.5, s * 0.15);
      bigEar.rotation.y = Math.PI / 2;
      bigEar.rotation.x = s * -0.25;
      const ribbon = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(0.03, 0.24, 0.012)), ribbonMat);
      ribbon.position.set(0.03, 0.44, s * 0.28);
      ribbon.rotation.x = s * 0.18;
      trophy.add(bigEar, ribbon);
    }
    trophy.add(base, body, rim);
    return trophy;
  }

  if (competitionId === 'WORLD_CUP') {
    // TAÇA DA COPA DO MUNDO FIFA (Ouro 18k + 2 anéis verdes de malaquita + globo dourado)
    const goldBase = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(0.13, 0.15, 0.07, 24)),
      goldMat,
    );
    goldBase.position.y = 0.035;
    const greenRing1 = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(0.132, 0.138, 0.024, 24)),
      malachiteMat,
    );
    greenRing1.position.y = 0.082;
    const greenRing2 = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(0.125, 0.13, 0.024, 24)),
      malachiteMat,
    );
    greenRing2.position.y = 0.125;
    const spiralStem = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(0.11, 0.075, 0.34, 16)),
      goldMat,
    );
    spiralStem.position.y = 0.31;
    const worldGlobe = new THREE.Mesh(bag.trackGeo(new THREE.SphereGeometry(0.145, 24, 18)), goldMat);
    worldGlobe.position.y = 0.58;
    trophy.add(goldBase, greenRing1, greenRing2, spiralStem, worldGlobe);
    return trophy;
  }

  // TAÇA DO BRASILEIRÃO / LIGAS NACIONAIS & COPAS (Cálice dourado e prateado com fitas nas alças)
  const plinth = new THREE.Mesh(
    bag.trackGeo(new THREE.CylinderGeometry(0.16, 0.19, 0.12, 24)),
    woodMat,
  );
  plinth.position.y = 0.06;
  const stem = new THREE.Mesh(
    bag.trackGeo(new THREE.CylinderGeometry(0.075, 0.13, 0.24, 20)),
    silverMat,
  );
  stem.position.y = 0.24;
  const crownCup = new THREE.Mesh(
    bag.trackGeo(new THREE.CylinderGeometry(0.2, 0.09, 0.36, 24)),
    goldMat,
  );
  crownCup.position.y = 0.54;
  for (const s of [-1, 1]) {
    const fin = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(0.035, 0.32, 0.08)), silverMat);
    fin.position.set(0, 0.52, s * 0.17);
    fin.rotation.x = s * -0.22;
    const rib = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(0.028, 0.24, 0.012)), ribbonMat);
    rib.position.set(0.02, 0.42, s * 0.21);
    trophy.add(fin, rib);
  }
  trophy.add(plinth, stem, crownCup);
  return trophy;
}

export interface CeremonyStageHandles {
  stageGroup: THREE.Group;
  trophyGroup: THREE.Group;
  podiumSurfaceY: number;
  pedestalTopPos: THREE.Vector3;
  updateEffects: (timeSec: number, dt: number, liftTriggered: boolean) => void;
}

interface ConfettiPiece {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  spinX: number;
  spinY: number;
}

/**
 * Constrói no círculo central (0,0,0) o Palco Oficial de Campeão estilo FIFA:
 * - Pódio metálico iluminado + Pórtico traseiro "★ CAMPEÃO ★"
 * - Pedestal frontal da Taça + 4 torres de fogos dourados + 460 confetes físicos instanciados!
 */
export function buildChampionshipCeremonyStage(params: {
  root: THREE.Object3D;
  bag: StadiumResourceBag;
  competitionId: AnyCompetitionId;
  competitionTitle: string;
  championClub: ClubData;
  theme: CompetitionTheme;
}): CeremonyStageHandles {
  const { root, bag, competitionId, competitionTitle, championClub, theme } = params;
  const stageGroup = new THREE.Group();
  root.add(stageGroup);

  const podiumSurfaceY = 0.34;
  const darkMetalMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#11141D', roughness: 0.38, metalness: 0.62 }),
  );
  const goldTrimMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FACC15' }));
  const accentTrimMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: theme.accentPrimary }));

  // Plataforma principal onde os 11 jogadores comemoram (voltada para +X!)
  const platform = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(5.6, podiumSurfaceY, 12.6)),
    darkMetalMat,
  );
  platform.position.set(-0.3, podiumSurfaceY / 2, 0);
  stageGroup.add(platform);

  const frontLed = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(0.08, 0.08, 12.64)),
    goldTrimMat,
  );
  frontLed.position.set(2.51, podiumSurfaceY - 0.04, 0);
  stageGroup.add(frontLed);

  // Tapete central do campeão até o pedestal da taça
  const carpetMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: theme.accentPrimary, roughness: 0.75 }),
  );
  const carpet = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(3.6, 0.03, 2.4)), carpetMat);
  carpet.position.set(0.65, podiumSurfaceY + 0.015, 0);
  stageGroup.add(carpet);

  // Pórtico Traseiro Oficial "★ CAMPEÃO ★" (em x = -2.7, olhando para +X)
  const archTex = bag.trackTex(
    createArchBannerTexture(
      competitionTitle,
      championClub.name,
      theme.accentPrimary,
      championClub.primaryColor,
    ),
  );
  const archBannerMat = bag.trackMat(new THREE.MeshBasicMaterial({ map: archTex }));
  const archBoard = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(0.28, 2.5, 11.8)), archBannerMat);
  archBoard.position.set(-2.65, podiumSurfaceY + 2.85, 0);
  stageGroup.add(archBoard);

  for (const sz of [-5.75, 5.75]) {
    const pillar = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(0.42, 4.1, 0.42)),
      darkMetalMat,
    );
    pillar.position.set(-2.65, podiumSurfaceY + 2.05, sz);
    const strip = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(0.46, 4.0, 0.1)),
      accentTrimMat,
    );
    strip.position.set(-2.65, podiumSurfaceY + 2.05, sz);
    stageGroup.add(pillar, strip);
  }

  // Pedestal Frontal do Capitão (x = +1.55, z = 0)
  const pedestalH = 0.86;
  const pedestal = new THREE.Mesh(
    bag.trackGeo(new THREE.CylinderGeometry(0.26, 0.32, pedestalH, 8)),
    darkMetalMat,
  );
  pedestal.position.set(1.55, podiumSurfaceY + pedestalH / 2, 0);
  const pedestalRing = new THREE.Mesh(
    bag.trackGeo(new THREE.CylinderGeometry(0.275, 0.275, 0.06, 16)),
    goldTrimMat,
  );
  pedestalRing.position.set(1.55, podiumSurfaceY + pedestalH - 0.04, 0);
  stageGroup.add(pedestal, pedestalRing);

  const pedestalTopPos = new THREE.Vector3(1.55, podiumSurfaceY + pedestalH, 0);

  // Taça 3D Esculpida
  const trophyGroup = buildCompetitionTrophy3D(bag, competitionId, theme.accentPrimary);
  trophyGroup.position.copy(pedestalTopPos);
  root.add(trophyGroup);

  // Luz dourada dedicada sobre a taça e o capitão
  const heroSpot = new THREE.PointLight('#FFFBEB', 2.6, 22);
  heroSpot.position.set(3.2, 5.2, 0);
  stageGroup.add(heroSpot);

  // 4 Fontes Pirotécnicas (Chamas/Faíscas douradas nos cantos do palco!)
  const pyroMat = bag.trackMat(
    new THREE.MeshBasicMaterial({ color: '#FDE047', transparent: true, opacity: 0.9 }),
  );
  const pyroCones: THREE.Mesh[] = [];
  const pyroCoords: [number, number][] = [
    [1.8, -5.6],
    [1.8, 5.6],
    [-2.2, -6.6],
    [-2.2, 6.6],
  ];
  const coneGeo = bag.trackGeo(new THREE.ConeGeometry(0.38, 3.6, 8));
  for (const [px, pz] of pyroCoords) {
    const nozzle = new THREE.Mesh(
      bag.trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.25, 8)),
      darkMetalMat,
    );
    nozzle.position.set(px, 0.12, pz);
    stageGroup.add(nozzle);

    const flame = new THREE.Mesh(coneGeo, pyroMat);
    flame.position.set(px, 1.9, pz);
    flame.rotation.x = Math.PI; // Ponta fina embaixo saindo do canhão, abrindo no alto!
    flame.visible = false;
    stageGroup.add(flame);
    pyroCones.push(flame);
  }

  // 460 Confetes Metálicos 3D Instanciados (Ouro + Cor Primária do Clube + Branco)
  const CONFETTI_COUNT = 460;
  const confGeo = bag.trackGeo(new THREE.PlaneGeometry(0.13, 0.065));
  const confMat = bag.trackMat(
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  );
  const confettiMesh = new THREE.InstancedMesh(confGeo, confMat, CONFETTI_COUNT);
  confettiMesh.frustumCulled = false;

  const palette = [
    new THREE.Color('#FACC15'),
    new THREE.Color(championClub.primaryColor || '#38BDF8'),
    new THREE.Color('#F8FAFC'),
    new THREE.Color(theme.accentPrimary),
  ];

  const pieces: ConfettiPiece[] = [];
  const dummy = new THREE.Object3D();

  const respawnPiece = (p: ConfettiPiece, initialBurst: boolean) => {
    const side = Math.random() < 0.5 ? -1 : 1;
    if (initialBurst) {
      p.x = -1.5 + Math.random() * 4.5;
      p.y = 0.6 + Math.random() * 2.2;
      p.z = side * (2.5 + Math.random() * 4.5);
      p.vx = (Math.random() - 0.35) * 4.2;
      p.vy = 6.5 + Math.random() * 7.5;
      p.vz = -side * (1.2 + Math.random() * 3.2);
    } else {
      p.x = -5 + Math.random() * 11;
      p.y = 7.5 + Math.random() * 5.5;
      p.z = -9 + Math.random() * 18;
      p.vx = (Math.random() - 0.5) * 1.4;
      p.vy = -(1.2 + Math.random() * 1.8);
      p.vz = (Math.random() - 0.5) * 1.4;
    }
    p.rx = Math.random() * Math.PI * 2;
    p.ry = Math.random() * Math.PI * 2;
    p.spinX = 3 + Math.random() * 6;
    p.spinY = 3 + Math.random() * 6;
  };

  for (let i = 0; i < CONFETTI_COUNT; i++) {
    const piece: ConfettiPiece = {
      x: 0,
      y: -10,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      spinX: 4,
      spinY: 4,
    };
    respawnPiece(piece, true);
    pieces.push(piece);
    confettiMesh.setColorAt(i, palette[i % palette.length]);
    dummy.position.set(0, -10, 0);
    dummy.updateMatrix();
    confettiMesh.setMatrixAt(i, dummy.matrix);
  }
  if (confettiMesh.instanceColor) confettiMesh.instanceColor.needsUpdate = true;
  confettiMesh.visible = false;
  stageGroup.add(confettiMesh);

  let burstStarted = false;

  return {
    stageGroup,
    trophyGroup,
    podiumSurfaceY,
    pedestalTopPos,
    updateEffects: (timeSec, dt, liftTriggered) => {
      if (!liftTriggered) {
        burstStarted = false;
        confettiMesh.visible = false;
        for (const f of pyroCones) f.visible = false;
        heroSpot.intensity = 2.4 + Math.sin(timeSec * 4) * 0.25;
        return;
      }

      if (!burstStarted) {
        burstStarted = true;
        for (const p of pieces) respawnPiece(p, true);
      }

      confettiMesh.visible = true;
      heroSpot.intensity = 3.8 + Math.sin(timeSec * 14) * 0.6;

      // Fogos piscam intensos nos primeiros 4.5s após a levantada e depois pulsam ritmados
      for (let i = 0; i < pyroCones.length; i++) {
        const f = pyroCones[i];
        f.visible = true;
        const flicker = 0.78 + Math.abs(Math.sin(timeSec * 19 + i * 1.7)) * 0.55;
        f.scale.set(0.85 + flicker * 0.25, flicker, 0.85 + flicker * 0.25);
        f.position.y = 0.25 + (3.6 * flicker) / 2;
      }

      for (let i = 0; i < CONFETTI_COUNT; i++) {
        const p = pieces[i];
        p.vy = Math.max(-2.3, p.vy - 6.8 * dt);
        p.vx *= 1 - 0.9 * dt;
        p.vz *= 1 - 0.9 * dt;
        p.x += (p.vx + Math.sin(timeSec * 2.5 + i) * 0.45) * dt;
        p.y += p.vy * dt;
        p.z += (p.vz + Math.cos(timeSec * 2.1 + i) * 0.45) * dt;
        p.rx += p.spinX * dt;
        p.ry += p.spinY * dt;

        if (p.y < 0.08) {
          respawnPiece(p, false);
        }

        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.rx, p.ry, 0);
        dummy.updateMatrix();
        confettiMesh.setMatrixAt(i, dummy.matrix);
      }
      confettiMesh.instanceMatrix.needsUpdate = true;
    },
  };
}

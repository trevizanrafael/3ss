import * as THREE from 'three';
import { PITCH } from '../../physics/pitchConstants';
import { buildSantosCityscape } from '../cityscapes/santosCityscape';
import { buildInstancedCrowd } from '../shared/crowdBuilder';
import { attachPitchGoalsAndAdboards } from '../shared/pitchAndGoals';
import { StadiumResourceBag } from '../shared/stadiumDisposer';
import {
  CrowdSeatPoint,
  CustomIntroCameraFrame,
  Stadium3DHandles,
  VenueBuildParams,
} from '../types';

function createAlvinegroBannerTexture(
  headline: string,
  subline: string,
  goldAccent = false,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 192;
  const ctx = cv.getContext('2d')!;

  ctx.fillStyle = '#0B0B0D';
  ctx.fillRect(0, 0, 1024, 192);

  // Listras alvinegras nas extremidades + moldura dourada real
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 1024, 16);
  ctx.fillRect(0, 176, 1024, 16);
  for (let sx = 18; sx < 130; sx += 28) {
    ctx.fillRect(sx, 16, 14, 160);
    ctx.fillRect(1024 - sx - 14, 16, 14, 160);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = goldAccent ? '#FACC15' : '#F8FAFC';
  ctx.font = '900 56px "Barlow Condensed", sans-serif';
  ctx.fillText(headline, 512, 82);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '700 28px "Barlow Condensed", sans-serif';
  ctx.fillText(subline, 512, 140);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * ESTÁDIO URBANO CALDEIRA — VILA BELMIRO (SANTOS FC)
 * Fiel ao lendário "Alçapão" tradicional da Rua Princesa Isabel:
 * - Camarotes térreos envidraçados no nível do gramado (Setor Oeste -X, de frente pra câmera TV!)
 * - Cobertura branca histórica em arco cobrindo APENAS a Social + Cabines de imprensa suspensas (3 lados abertos!)
 * - Placas de vidro temperado ao redor do campo deixando a torcida colada na linha
 * - Muros alvinegros externos, fachada "Estádio Urbano Caldeira" + Mural Rei Pelé #10
 * - Sobrevoo inicial de Drone pela cidade de Santos (sobrados da Vila, Canal, Orla/Prédios, Monte Serrat e Porto!)
 */
export function buildVilaBelmiroStadium(params: VenueBuildParams): Stadium3DHandles {
  const { club, theme, rivalClub, derbyTitle, atmosphereCtx } = params;
  const root = new THREE.Group();
  const bag = new StadiumResourceBag();

  const stageUpper = (atmosphereCtx?.stageLabel ?? '').toUpperCase();
  const isHotMatch =
    Boolean(atmosphereCtx?.isRivalry) ||
    theme.id === 'LIBERTADORES' ||
    stageUpper.includes('FINAL') ||
    stageUpper.includes('SEMI');
  const intensity01 = isHotMatch ? 0.94 : 0.78;

  // 1. Gramado da Vila + Placas mais próximas da linha lateral (Alçapão!)
  const pitchHandles = attachPitchGoalsAndAdboards(
    root,
    bag,
    club,
    theme,
    rivalClub,
    derbyTitle,
    {
      stripeCount: 16,
      lightGrassHex: '#248641',
      darkGrassHex: '#1D7035',
      confettiColor: 'rgba(248, 250, 252, 0.82)',
      surroundColorHex: '#EAECEF', // Piso claro característico ao redor da grama na Vila!
    },
    PITCH.HALF_W + 3.1,
    PITCH.HALF_L + 3.8,
    'VILA BELMIRO • ALÇAPÃO ALVINEGRO',
  );

  // 2. PLACAS DE VIDRO TEMPERADO + MURETA ALVINEGRA AO REDOR DO GRAMADO
  const lowWallMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 }));
  const glassMat = bag.trackMat(
    new THREE.MeshStandardMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.28,
      roughness: 0.12,
      metalness: 0.4,
    }),
  );
  const sideWallGeo = bag.trackGeo(new THREE.BoxGeometry(0.18, 0.65, PITCH.LENGTH + 6));
  const sideGlassGeo = bag.trackGeo(new THREE.BoxGeometry(0.08, 1.15, PITCH.LENGTH + 6));
  for (const sx of [-1, 1]) {
    const wx = sx * (PITCH.HALF_W + 4.05);
    const mw = new THREE.Mesh(sideWallGeo, lowWallMat);
    mw.position.set(wx, 0.32, 0);
    const gl = new THREE.Mesh(sideGlassGeo, glassMat);
    gl.position.set(wx, 1.22, 0);
    root.add(mw, gl);
  }

  // 3. SETOR OESTE (-X, RUA PRINCESA ISABEL — DE FRENTE PARA A CÂMERA DE TV!):
  //    - Camarotes Térreos iluminados no nível do gramado
  //    - Cadeiras Cativas / Social acima
  //    - Cabines de Imprensa suspensas + Cobertura Branca Clássica Exclusiva!
  const whiteConcreteMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.68 }),
  );
  const darkStripeMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72 }),
  );
  const suiteGlowMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FEF3C7' }));
  const suiteFrameMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.4 }),
  );

  // Camarotes Térreos (marca registrada da Vila Belmiro!)
  const groundSuitesBack = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(2.8, 2.85, PITCH.LENGTH - 4)),
    suiteFrameMat,
  );
  groundSuitesBack.position.set(-(PITCH.HALF_W + 5.7), 1.42, 0);
  root.add(groundSuitesBack);

  const suiteWinGeo = bag.trackGeo(new THREE.PlaneGeometry(3.8, 1.75));
  for (let sz = -46; sz <= 46; sz += 4.6) {
    const win = new THREE.Mesh(suiteWinGeo, suiteGlowMat);
    win.rotation.y = Math.PI / 2;
    win.position.set(-(PITCH.HALF_W + 4.28), 1.52, sz);
    root.add(win);
  }

  const fanPositions: CrowdSeatPoint[] = [];
  const colWhite = new THREE.Color('#F8FAFC');
  const colBlack = new THREE.Color('#111827');
  const colGold = new THREE.Color('#FACC15');
  const colRival1 = new THREE.Color(rivalClub?.primaryColor || '#EF4444');
  const colRival2 = new THREE.Color(rivalClub?.secondaryColor || '#F8FAFC');

  const pickSantosColor = () => {
    const r = Math.random();
    return r < 0.66 ? colWhite : r < 0.94 ? colBlack : colGold;
  };

  // Arquibancada Social Oeste (sobe a partir do teto dos Camarotes Térreos!)
  const westWidthZ = PITCH.LENGTH + 2;
  for (let tier = 0; tier < 8; tier++) {
    const y = 3.15 + tier * 1.32;
    const x = -(PITCH.HALF_W + 5.2 + tier * 1.42);
    const step = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(1.65, 1.35, westWidthZ)),
      tier % 2 === 0 ? whiteConcreteMat : darkStripeMat,
    );
    step.position.set(x, y - 0.35, 0);
    root.add(step);

    for (let z = -49; z <= 49; z += 2.05) {
      fanPositions.push({
        x: x + 0.15,
        baseY: y + 0.48,
        z: z + (Math.random() - 0.5) * 0.4,
        phase: Math.random() * Math.PI * 2,
        color: pickSantosColor(),
      });
    }
  }

  // Cabines de Imprensa Envidraçadas no topo da Social + Cobertura Branca Histórica
  const pressBox = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(3.2, 2.7, 56)),
    suiteFrameMat,
  );
  pressBox.position.set(-(PITCH.HALF_W + 16.5), 14.8, 0);
  const pressGlass = new THREE.Mesh(
    bag.trackGeo(new THREE.PlaneGeometry(54, 1.6)),
    bag.trackMat(new THREE.MeshBasicMaterial({ color: '#BAE6FD' })),
  );
  pressGlass.rotation.y = Math.PI / 2;
  pressGlass.position.set(-(PITCH.HALF_W + 14.85), 15.0, 0);
  root.add(pressBox, pressGlass);

  const whiteRoofMat = bag.trackMat(
    new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.38, metalness: 0.15 }),
  );
  const socialRoof = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(15.2, 0.65, PITCH.LENGTH + 6)),
    whiteRoofMat,
  );
  socialRoof.position.set(-(PITCH.HALF_W + 10.6), 17.2, 0);
  socialRoof.rotation.z = -0.06;
  const socialLightStrip = new THREE.Mesh(
    bag.trackGeo(new THREE.BoxGeometry(0.55, 0.45, PITCH.LENGTH - 6)),
    bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FFFBEB' })),
  );
  socialLightStrip.position.set(-(PITCH.HALF_W + 3.4), 16.55, 0);
  root.add(socialRoof, socialLightStrip);

  // 4. ARQUIBANCADAS DESCOBERTAS NORTE (-Z) & SUL (+Z, TORCIDA JOVEM) + LESTE (+X BAIXA ASSIMÉTRICA!)
  const nsSpanX = PITCH.WIDTH + 12;
  for (let tier = 0; tier < 7; tier++) {
    const y = 1.25 + tier * 1.38;
    const zOff = PITCH.HALF_L + 4.8 + tier * 1.48;
    const stepGeo = bag.trackGeo(new THREE.BoxGeometry(nsSpanX, 1.4, 1.65));
    const mat = tier % 2 === 0 ? whiteConcreteMat : darkStripeMat;

    const nStep = new THREE.Mesh(stepGeo, mat);
    nStep.position.set(0, y - 0.35, -zOff);
    const sStep = new THREE.Mesh(stepGeo, mat);
    sStep.position.set(0, y - 0.35, zOff);
    root.add(nStep, sStep);

    for (let x = -PITCH.HALF_W - 2; x <= PITCH.HALF_W + 2; x += 1.95) {
      for (const zSign of [-1, 1]) {
        const isVisitorCorner = Boolean(rivalClub) && zSign === -1 && x > 14;
        fanPositions.push({
          x: x + (Math.random() - 0.5) * 0.4,
          baseY: y + 0.48,
          z: zSign * zOff,
          phase: Math.random() * Math.PI * 2,
          color: isVisitorCorner
            ? Math.random() < 0.65
              ? colRival1
              : colRival2
            : pickSantosColor(),
        });
      }
    }
  }

  // Setor Leste (+X, Rua José de Alencar): mais baixo e descoberto como na Vila real!
  for (let tier = 0; tier < 5; tier++) {
    const y = 1.2 + tier * 1.28;
    const xOff = PITCH.HALF_W + 4.8 + tier * 1.48;
    const eStep = new THREE.Mesh(
      bag.trackGeo(new THREE.BoxGeometry(1.65, 1.32, PITCH.LENGTH + 2)),
      tier % 2 === 0 ? whiteConcreteMat : darkStripeMat,
    );
    eStep.position.set(xOff, y - 0.35, 0);
    root.add(eStep);

    for (let z = -48; z <= 48; z += 2.1) {
      fanPositions.push({
        x: xOff,
        baseY: y + 0.48,
        z: z + (Math.random() - 0.5) * 0.4,
        phase: Math.random() * Math.PI * 2,
        color: pickSantosColor(),
      });
    }
  }

  // Faixas Históricas Internas no Topo das Arquibancadas Norte e Sul
  const southBannerTex = bag.trackTex(
    createAlvinegroBannerTexture('NASCER, VIVER E NO SANTOS MORRER', 'ALÇAPÃO DA VILA BELMIRO • DESDE 1916'),
  );
  const northBannerTex = bag.trackTex(
    createAlvinegroBannerTexture('REI PELÉ ETERNO #10', 'A VILA MAIS FAMOSA DO MUNDO', true),
  );
  const bannerGeo = bag.trackGeo(new THREE.PlaneGeometry(44, 3.6));
  const southBanner = new THREE.Mesh(bannerGeo, bag.trackMat(new THREE.MeshBasicMaterial({ map: southBannerTex })));
  southBanner.position.set(0, 11.4, PITCH.HALF_L + 14.8);
  southBanner.rotation.y = Math.PI;
  const northBanner = new THREE.Mesh(bannerGeo, bag.trackMat(new THREE.MeshBasicMaterial({ map: northBannerTex })));
  northBanner.position.set(0, 11.4, -(PITCH.HALF_L + 14.8));
  root.add(southBanner, northBanner);

  // Torres Metálicas de Refletores no Lado Descoberto Leste (+X)
  const towerMat = bag.trackMat(new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.45 }));
  const bulbMat = bag.trackMat(new THREE.MeshBasicMaterial({ color: '#FFFBEB' }));
  for (const tz of [-50, 0, 50]) {
    const pole = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(0.95, 25, 0.95)), towerMat);
    pole.position.set(PITCH.HALF_W + 12.8, 12.5, tz);
    const head = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(1.1, 2.8, 5.4)), bulbMat);
    head.position.set(PITCH.HALF_W + 12.4, 25.2, tz);
    head.lookAt(0, 0, tz * 0.6);
    root.add(pole, head);
  }

  // 5. FACHADA EXTERNA ALVINEGRA (Muros da Rua Princesa Isabel & Tiradentes p/ o Voo de Drone!)
  const facadeGroup = new THREE.Group();
  const extWallNSGeo = bag.trackGeo(new THREE.BoxGeometry(106, 12.5, 1.2));
  const extWallWGeo = bag.trackGeo(new THREE.BoxGeometry(1.2, 16.5, 134));
  const extWallEGeo = bag.trackGeo(new THREE.BoxGeometry(1.2, 9.2, 134));

  const nExt = new THREE.Mesh(extWallNSGeo, whiteConcreteMat);
  nExt.position.set(-2, 6.25, -67.2);
  const sExt = new THREE.Mesh(extWallNSGeo, whiteConcreteMat);
  sExt.position.set(-2, 6.25, 67.2);
  const wExt = new THREE.Mesh(extWallWGeo, whiteConcreteMat);
  wExt.position.set(-54.8, 8.25, 0);
  const eExt = new THREE.Mesh(extWallEGeo, whiteConcreteMat);
  eExt.position.set(51.2, 4.6, 0);
  facadeGroup.add(nExt, sExt, wExt, eExt);

  // Listras horizontais pretas clássicas do muro externo da Vila + Letreiro Urbano Caldeira!
  const stripeNS = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(106.4, 1.8, 1.35)), darkStripeMat);
  stripeNS.position.set(-2, 9.5, -67.2);
  const stripeW = new THREE.Mesh(bag.trackGeo(new THREE.BoxGeometry(1.35, 2.1, 134.4)), darkStripeMat);
  stripeW.position.set(-54.8, 12.2, 0);
  facadeGroup.add(stripeNS, stripeW);

  const facadeSignTex = bag.trackTex(
    createAlvinegroBannerTexture(
      'ESTÁDIO URBANO CALDEIRA',
      'SANTOS FUTEBOL CLUBE • RUA PRINCESA ISABEL • SANTOS - SP',
      true,
    ),
  );
  const facadeSignMat = bag.trackMat(new THREE.MeshBasicMaterial({ map: facadeSignTex }));
  const signNorth = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(54, 7.2)), facadeSignMat);
  signNorth.position.set(-4, 7.4, -67.95);
  signNorth.rotation.y = Math.PI;
  const signWest = new THREE.Mesh(bag.trackGeo(new THREE.PlaneGeometry(58, 7.6)), facadeSignMat);
  signWest.position.set(-55.55, 8.2, -16);
  signWest.rotation.y = -Math.PI / 2;
  facadeGroup.add(signNorth, signWest);
  root.add(facadeGroup);

  // 6. CIDADE DE SANTOS (Visível durante o sobrevoo de Drone; desligada após entrar no gramado = 0 custo!)
  const santosCity = buildSantosCityscape(bag);
  root.add(santosCity);

  const crowd = buildInstancedCrowd(root, bag, fanPositions);

  const camOut = new THREE.Vector3();
  const lookOut = new THREE.Vector3();

  // COREOGRAFIA DE DRONE EM 3 TOMADAS (6.4s totais, 100% passável no [A]):
  // 1) 0.0..2.8s: Drone externo sobre o bairro da Vila Belmiro mostrando Santos (Orla/Prédios Tortos, Canal, Monte Serrat e Porto) + Fachada Urbano Caldeira!
  // 2) 2.8..4.6s: Mergulho rasante cruzando sobre a Cobertura Branca da Rua Princesa Isabel p/ dentro do Alçapão!
  // 3) 4.6..6.4s: Travelling baixo no gramado passando pelos 22 titulares alinhados!
  const sampleIntroCamera = (
    elapsedSec: number,
    totalDurationSec: number,
    lineX: number,
  ): CustomIntroCameraFrame => {
    if (elapsedSec < 2.85) {
      const t = elapsedSec / 2.85;
      const smooth = t * t * (3 - 2 * t);
      camOut.set(-92 + smooth * 30, 56 - smooth * 25, -138 + smooth * 70);
      lookOut.set(12 - smooth * 14, 12 - smooth * 6, 85 - smooth * 80);
      return { camPos: camOut, lookAt: lookOut, showExteriorCity: true };
    }

    if (elapsedSec < 4.65) {
      const t = (elapsedSec - 2.85) / 1.8;
      const smooth = t * t * (3 - 2 * t);
      camOut.set(-62 + smooth * 88, 31 - smooth * 17, -68 + smooth * 52);
      lookOut.set(-8 + smooth * 4, 5.5 - smooth * 3.8, 5 - smooth * 5);
      return { camPos: camOut, lookAt: lookOut, showExteriorCity: t < 0.72 };
    }

    const rem = Math.max(0.2, totalDurationSec - 4.65);
    const t3 = Math.min(1, (elapsedSec - 4.65) / rem);
    const panZ = -9.0 + t3 * 14.5;
    camOut.set(lineX + 6.4, 1.85, panZ);
    lookOut.set(lineX, 1.35, panZ - 1.2);
    return { camPos: camOut, lookAt: lookOut, showExteriorCity: false, usePitchLineupShot: true };
  };

  return {
    root,
    ballMesh: pitchHandles.ballMesh,
    targetRingLeft: pitchHandles.targetRingLeft,
    targetRingRight: pitchHandles.targetRingRight,
    archPreset: 'ICONIC_CUSTOM',
    atmosphereIntensity01: intensity01,
    introDurationSec: 6.4,
    skyColorHex: '#0A192F',
    fogDensity: 0.0031,
    sampleIntroCamera,
    setExteriorVisible: (visible: boolean) => {
      santosCity.visible = visible;
      facadeGroup.visible = visible;
    },
    updateDynamicElements: (timeSec, netRipple, netHitPoint, celebrating, showCornerTargets, cameraPos) => {
      pitchHandles.stepGoalNetsAndRings(timeSec, netRipple, netHitPoint, showCornerTargets);
      crowd.updateCrowd(timeSec, celebrating, intensity01, cameraPos);
    },
    dispose: () => bag.disposeAll(),
  };
}

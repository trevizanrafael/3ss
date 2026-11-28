import * as THREE from 'three';
import { resolveClubKitSpec } from '../../data/clubs/kitCatalog';
import { ClubData, KitVisualSpec } from '../../data/clubs/types';
import { CareerPlayer } from '../../domains/player/playerTypes';

function hexLum(hex: string): number {
  const c = hex.replace('#', '');
  if (c.length !== 6) return 0.5;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function readableTextOn(bgHex: string): string {
  return hexLum(bgHex) > 0.6 ? '#101218' : '#F8FAFC';
}

function makeCanvasTex(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rosto expressivo estilo Blocky Arcade:
 * Sobrancelhas retangulares marcantes, olhos verticais limpos, sorriso confiante/focado e barba em blocos!
 */
export function createArcadeFaceTexture(player: CareerPlayer): THREE.CanvasTexture {
  const { appearance } = player;
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;

  ctx.fillStyle = appearance.skinTone;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  ctx.fillRect(0, 448, 512, 64);

  const browCol = hexLum(appearance.hairColor) > 0.55 ? '#2A1B12' : appearance.hairColor;
  const expr = appearance.expression ?? 'CONFIANTE';

  ctx.fillStyle = browCol;
  ctx.save();
  ctx.translate(178, 174);
  ctx.rotate(expr === 'FOCADO' ? 0.08 : expr === 'MARRENTO' ? -0.12 : -0.04);
  ctx.fillRect(-48, -14, 96, 26);
  ctx.restore();

  ctx.save();
  ctx.translate(334, 174);
  ctx.rotate(expr === 'FOCADO' ? -0.08 : expr === 'MARRENTO' ? 0.06 : 0.04);
  ctx.fillRect(-48, -14, 96, 26);
  ctx.restore();

  const eyeBase = '#141110';
  for (const ex of [184, 328]) {
    ctx.fillStyle = eyeBase;
    ctx.fillRect(ex - 21, 214, 42, 82);
    ctx.fillStyle = appearance.eyeColor || '#3B2F2F';
    ctx.fillRect(ex - 15, 272, 30, 18);
  }

  const beard = appearance.facialHair ?? 'LIMPO';
  const beardCol = hexLum(appearance.hairColor) > 0.65 ? '#3A281C' : appearance.hairColor;
  ctx.fillStyle = beardCol;

  if (beard === 'BARBA_CHEIA') {
    ctx.globalAlpha = 0.92;
    ctx.fillRect(46, 336, 420, 145);
    ctx.clearRect(156, 342, 200, 56);
    ctx.fillStyle = appearance.skinTone;
    ctx.fillRect(156, 342, 200, 56);
    ctx.fillStyle = beardCol;
    ctx.fillRect(166, 322, 180, 24);
    ctx.globalAlpha = 1;
  } else if (beard === 'BARBA_BAIXA') {
    ctx.globalAlpha = 0.45;
    ctx.fillRect(60, 355, 392, 120);
    ctx.fillStyle = appearance.skinTone;
    ctx.globalAlpha = 1;
    ctx.fillRect(162, 345, 188, 52);
    ctx.fillStyle = beardCol;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(176, 326, 160, 18);
    ctx.globalAlpha = 1;
  } else if (beard === 'CAVANHAQUE') {
    ctx.fillRect(178, 322, 156, 20);
    ctx.fillRect(196, 408, 120, 58);
  } else if (beard === 'BIGODE') {
    ctx.fillRect(174, 324, 164, 22);
  }

  ctx.strokeStyle = '#1A110E';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';

  if (expr === 'CONFIANTE') {
    ctx.beginPath();
    ctx.moveTo(212, 366);
    ctx.quadraticCurveTo(262, 394, 304, 356);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(298, 346);
    ctx.lineTo(314, 364);
    ctx.stroke();
  } else if (expr === 'ALEGRE') {
    ctx.fillStyle = '#1A110E';
    ctx.fillRect(198, 352, 116, 46);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(208, 358, 96, 18);
  } else if (expr === 'MARRENTO') {
    ctx.beginPath();
    ctx.moveTo(214, 370);
    ctx.lineTo(298, 358);
    ctx.stroke();
  }

  return makeCanvasTex(cv);
}

/**
 * Pinta o padrão têxtil autêntico do clube no Canvas 512x512 (usado na frente e nas costas!).
 */
function paintJerseyPattern(
  ctx: CanvasRenderingContext2D,
  spec: KitVisualSpec,
  isBack: boolean,
): void {
  const c1 = spec.shirtPrimary || '#F8FAFC';
  const c2 = spec.shirtSecondary || '#111827';
  const c3 = spec.shirtTertiary || '#F8FAFC';

  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 512, 512);

  switch (spec.pattern) {
    case 'SPFC_TRICOLOR_BAND': {
      // Camisa Branca clássica do São Paulo FC com faixa Vermelha - Branca - Preta no peito!
      ctx.fillStyle = c2; // Vermelho
      ctx.fillRect(0, 178, 512, 46);
      ctx.fillStyle = '#F8FAFC'; // Filete central branco
      ctx.fillRect(0, 224, 512, 22);
      ctx.fillStyle = c3; // Preto
      ctx.fillRect(0, 246, 512, 46);
      break;
    }

    case 'CHEST_BAND': {
      // Faixa horizontal nobre no peito (Boca Juniors Azul y Oro, Coritiba Jogadeira, Criciúma, Flamengo II...)
      if (spec.shirtTertiary) {
        ctx.fillStyle = c2;
        ctx.fillRect(0, 176, 512, 52);
        ctx.fillStyle = c3;
        ctx.fillRect(0, 228, 512, 52);
      } else {
        ctx.fillStyle = c2;
        ctx.fillRect(0, 176, 512, 108);
      }
      break;
    }

    case 'HORIZONTAL_HOOPS': {
      // Aros horizontais clássicos (Flamengo, Sport, Vitória, Sporting CP, Celtic, Fortaleza...)
      const hoopCount = 6;
      const h = 512 / hoopCount;
      for (let i = 0; i < hoopCount; i++) {
        if (i % 2 === 1) {
          ctx.fillStyle = c2;
          ctx.fillRect(0, i * h, 512, h);
          if (spec.shirtTertiary) {
            ctx.fillStyle = c3;
            ctx.fillRect(0, i * h - 5, 512, 10);
          }
        }
      }
      break;
    }

    case 'VERTICAL_STRIPES': {
      // Listras verticais tradicionais (Botafogo, Atlético-MG, Santos II, Milan, Inter, Juve, Argentina...)
      for (const sx of [36, 164, 292, 420]) {
        ctx.fillStyle = c2;
        ctx.fillRect(sx, 0, 56, 512);
      }
      break;
    }

    case 'TRICOLOR_VERTICAL': {
      // Listras verticais Tricolores com filetes brancos (Fluminense, Grêmio, Bahia II, São Paulo II!)
      const stripeW = 64;
      for (let i = 0; i < 8; i++) {
        const x = i * stripeW;
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.fillRect(x, 0, stripeW, 512);
        ctx.fillStyle = c3;
        ctx.fillRect(x - 5, 0, 10, 512);
      }
      break;
    }

    case 'DIAGONAL_SASH': {
      // Faixa diagonal clássica (Vasco da Gama, River Plate, Ponte Preta, Peru, Rayo Vallecano!)
      ctx.save();
      ctx.strokeStyle = c2;
      ctx.lineWidth = 96;
      ctx.beginPath();
      if (isBack) {
        ctx.moveTo(42, -30);
        ctx.lineTo(470, 542);
      } else {
        ctx.moveTo(470, -30);
        ctx.lineTo(42, 542);
      }
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'HALVES': {
      // Meio-a-meio vertical (Barcelona Blaugrana, Feyenoord, Galatasaray, Newell's...)
      ctx.fillStyle = isBack ? c1 : c2;
      ctx.fillRect(256, 0, 256, 512);
      if (isBack) {
        ctx.fillStyle = c2;
        ctx.fillRect(0, 0, 256, 512);
      }
      break;
    }

    case 'CENTER_STRIPE': {
      // Faixa vertical central icônica (PSG Hechter / Ajax!)
      const isAjaxLike = c1.toUpperCase() === '#F8FAFC' && !spec.shirtTertiary;
      const w = isAjaxLike ? 176 : 116;
      const x0 = (512 - w) / 2;
      if (spec.shirtTertiary) {
        ctx.fillStyle = c3;
        ctx.fillRect(x0 - 14, 0, w + 28, 512);
      }
      ctx.fillStyle = c2;
      ctx.fillRect(x0, 0, w, 512);
      break;
    }

    case 'PINSTRIPES': {
      // Risca-de-giz elegante (Corinthians Camisa II preta c/ listrinhas brancas!)
      ctx.fillStyle = c2;
      for (let x = 44; x < 480; x += 60) {
        ctx.fillRect(x, 0, 8, 512);
      }
      break;
    }

    default: {
      // SOLID / ARSENAL_SLEEVES: costuras esportivas sutis nas laterais
      if (!isBack) {
        ctx.strokeStyle = spec.trimColor || c2;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(76, 512);
        ctx.lineTo(76, 110);
        ctx.quadraticCurveTo(76, 50, 165, 38);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(436, 512);
        ctx.lineTo(436, 110);
        ctx.quadraticCurveTo(436, 50, 347, 38);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      break;
    }
  }
}

export function createArcadeJerseySideTexture(spec: KitVisualSpec): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;

  ctx.fillStyle = spec.shirtPrimary || '#F8FAFC';
  ctx.fillRect(0, 0, 256, 512);

  if (spec.pattern === 'SPFC_TRICOLOR_BAND') {
    ctx.fillStyle = spec.shirtSecondary;
    ctx.fillRect(0, 178, 256, 46);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 224, 256, 22);
    ctx.fillStyle = spec.shirtTertiary || '#111827';
    ctx.fillRect(0, 246, 256, 46);
  } else if (spec.pattern === 'CHEST_BAND') {
    if (spec.shirtTertiary) {
      ctx.fillStyle = spec.shirtSecondary;
      ctx.fillRect(0, 176, 256, 52);
      ctx.fillStyle = spec.shirtTertiary;
      ctx.fillRect(0, 228, 256, 52);
    } else {
      ctx.fillStyle = spec.shirtSecondary;
      ctx.fillRect(0, 176, 256, 108);
    }
  } else if (spec.pattern === 'HORIZONTAL_HOOPS') {
    const h = 512 / 6;
    for (let i = 0; i < 6; i++) {
      if (i % 2 === 1) {
        ctx.fillStyle = spec.shirtSecondary;
        ctx.fillRect(0, i * h, 256, h);
      }
    }
  }

  return makeCanvasTex(cv);
}

export function createArcadeJerseyFrontTexture(
  _player: CareerPlayer,
  team: ClubData,
  explicitSpec?: KitVisualSpec,
): THREE.CanvasTexture {
  const spec = explicitSpec ?? resolveClubKitSpec(team, 'HOME');
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;

  paintJerseyPattern(ctx, spec, false);

  // Gola esportiva
  ctx.fillStyle = spec.trimColor || spec.shirtSecondary;
  ctx.fillRect(164, 0, 184, 32);

  // Caso especial São Paulo FC / Botafogo-SP: Escudo centralizado exatamente sobre a faixa tricolor!
  if (spec.pattern === 'SPFC_TRICOLOR_BAND') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(212, 184);
    ctx.lineTo(300, 184);
    ctx.lineTo(300, 224);
    ctx.lineTo(256, 282);
    ctx.lineTo(212, 224);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(220, 212);
    ctx.lineTo(252, 212);
    ctx.lineTo(252, 266);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(260, 212);
    ctx.lineTo(292, 212);
    ctx.lineTo(260, 266);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#111827';
    ctx.fillRect(218, 190, 76, 18);
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 14px "Barlow Condensed", sans-serif';
    ctx.fillText(team.shortName.slice(0, 4), 256, 200);
    return makeCanvasTex(cv);
  }

  // Caso especial Vasco da Gama: Cruz de Malta vermelha sobre a faixa diagonal no peito esquerdo!
  if (team.id === 'vasco_da_gama_3454') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(338, 126, 28, 68);
    ctx.fillRect(326, 146, 52, 28);
    return makeCanvasTex(cv);
  }

  // Marca fornecedora minimalista no peito direito
  ctx.fillStyle = readableTextOn(spec.shirtPrimary);
  ctx.beginPath();
  ctx.moveTo(156, 134);
  ctx.lineTo(182, 170);
  ctx.lineTo(130, 170);
  ctx.closePath();
  ctx.fill();

  // Escudo estilizado do clube no peito esquerdo
  const badgeBg = spec.shirtSecondary || '#111827';
  ctx.fillStyle = badgeBg;
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(352, 152, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = readableTextOn(badgeBg);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 22px "Barlow Condensed", sans-serif';
  ctx.fillText(team.shortName.slice(0, 3), 352, 153);

  return makeCanvasTex(cv);
}

export function createArcadeJerseyBackTexture(
  player: CareerPlayer,
  team: ClubData,
  explicitSpec?: KitVisualSpec,
): THREE.CanvasTexture {
  const spec = explicitSpec ?? resolveClubKitSpec(team, 'HOME');
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;

  paintJerseyPattern(ctx, spec, true);

  // Em camisas muito listradas/quadriculadas, cria box limpo nas costas igual ao padrão UEFA/CONMEBOL!
  const needsBackBox =
    spec.pattern === 'VERTICAL_STRIPES' ||
    spec.pattern === 'TRICOLOR_VERTICAL' ||
    spec.pattern === 'HORIZONTAL_HOOPS' ||
    spec.pattern === 'HALVES';

  if (needsBackBox) {
    ctx.fillStyle = spec.shirtPrimary;
    ctx.globalAlpha = 0.86;
    ctx.fillRect(88, 168, 336, 268);
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = spec.trimColor || spec.shirtSecondary;
  ctx.fillRect(156, 0, 200, 28);

  const txtCol =
    spec.pattern === 'SPFC_TRICOLOR_BAND'
      ? '#DC2626'
      : readableTextOn(spec.shirtPrimary);
  const outlineCol = txtCol === '#F8FAFC' ? '#090A0D' : '#F8FAFC';

  const name = (player.shirtName || 'PRO').slice(0, 11).toUpperCase();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 56px "Barlow Condensed", sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = outlineCol;
  ctx.fillStyle = txtCol;
  ctx.strokeText(name, 256, 112);
  ctx.fillText(name, 256, 112);

  ctx.font = '900 244px "Barlow Condensed", sans-serif';
  ctx.lineWidth = 14;
  ctx.strokeText(String(player.shirtNumber), 256, 308);
  ctx.fillText(String(player.shirtNumber), 256, 308);

  return makeCanvasTex(cv);
}

export function createThreeStripesTexture(baseHex: string, stripeHex: string): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const sCol =
    stripeHex.toUpperCase() === baseHex.toUpperCase() ? readableTextOn(baseHex) : stripeHex;
  ctx.fillStyle = sCol;
  for (const x of [92, 120, 148]) {
    ctx.fillRect(x, 0, 16, 256);
  }
  return makeCanvasTex(cv);
}

import * as THREE from 'three';
import { PITCH } from '../../physics/pitchConstants';
import { CrowdSeatPoint } from '../types';
import { StadiumResourceBag } from './stadiumDisposer';

export interface InstancedCrowdController {
  mesh: THREE.InstancedMesh;
  updateCrowd: (
    timeSec: number,
    celebrating: boolean,
    intensity01: number,
    cameraPos?: THREE.Vector3,
  ) => void;
}

/**
 * Renderiza toda a torcida do estádio em 1 único Draw Call (InstancedMesh)
 * com ocultação dinâmica automática de qualquer torcedor perto da lente da câmera!
 */
export function buildInstancedCrowd(
  root: THREE.Group,
  bag: StadiumResourceBag,
  fanPositions: CrowdSeatPoint[],
): InstancedCrowdController {
  const fanGeo = bag.trackGeo(new THREE.BoxGeometry(0.48, 0.74, 0.44));
  const fanMat = bag.trackMat(new THREE.MeshLambertMaterial({ color: '#FFFFFF' }));
  const crowdInstanced = new THREE.InstancedMesh(fanGeo, fanMat, Math.max(1, fanPositions.length));

  const dummy = new THREE.Object3D();
  fanPositions.forEach((fp, idx) => {
    dummy.position.set(fp.x, fp.baseY, fp.z);
    dummy.scale.setScalar(1);
    dummy.lookAt(0, 0, 0);
    dummy.updateMatrix();
    crowdInstanced.setMatrixAt(idx, dummy.matrix);
    crowdInstanced.setColorAt(idx, fp.color);
  });
  crowdInstanced.instanceMatrix.needsUpdate = true;
  if (crowdInstanced.instanceColor) crowdInstanced.instanceColor.needsUpdate = true;
  root.add(crowdInstanced);

  let lastCelebrationState = false;
  let hadCameraCulledFans = false;

  const updateCrowd = (
    timeSec: number,
    celebrating: boolean,
    intensity01: number,
    cameraPos?: THREE.Vector3,
  ) => {
    const camNearStands =
      Boolean(cameraPos) &&
      (Math.abs(cameraPos!.x) > PITCH.HALF_W - 2.0 || Math.abs(cameraPos!.z) > PITCH.HALF_L - 2.0);
    const idleBounceAmp = celebrating ? 0.38 : intensity01 > 0.84 ? 0.065 : 0;

    if (idleBounceAmp > 0 || lastCelebrationState || camNearStands || hadCameraCulledFans) {
      lastCelebrationState = idleBounceAmp > 0;
      let culledNow = false;
      const freq = celebrating ? 9.2 : 4.2;

      fanPositions.forEach((fp, idx) => {
        if (cameraPos) {
          const dx = fp.x - cameraPos.x;
          const dy = fp.baseY - cameraPos.y;
          const dz = fp.z - cameraPos.z;
          const horizSq = dx * dx + dz * dz;
          if (horizSq + dy * dy < 121.0 || (horizSq < 64.0 && dy > -3.2)) {
            dummy.position.set(fp.x, fp.baseY, fp.z);
            dummy.scale.setScalar(0);
            dummy.updateMatrix();
            crowdInstanced.setMatrixAt(idx, dummy.matrix);
            culledNow = true;
            return;
          }
        }
        const jump =
          idleBounceAmp > 0 ? Math.abs(Math.sin(timeSec * freq + fp.phase)) * idleBounceAmp : 0;
        dummy.position.set(fp.x, fp.baseY + jump, fp.z);
        dummy.scale.setScalar(1);
        dummy.lookAt(0, 0, 0);
        dummy.updateMatrix();
        crowdInstanced.setMatrixAt(idx, dummy.matrix);
      });

      hadCameraCulledFans = culledNow;
      crowdInstanced.instanceMatrix.needsUpdate = true;
    }
  };

  return { mesh: crowdInstanced, updateCrowd };
}

import React, { forwardRef, useImperativeHandle, useRef, useMemo, useEffect, useCallback } from 'react';
import { Group, Mesh, CylinderGeometry, MeshStandardMaterial, Shape, ExtrudeGeometry } from 'three';
import { getLevelConfig } from '../levelConfig';
import { GameState } from '../types';

const PIPE_RADIUS = 1.2;
const PIPE_BODY_HEIGHT = 20;
const COIN_RADIUS = 0.6;
const COIN_HEIGHT = 0.2;

export interface PipeSegment {
  group: Group;
  pipes: Mesh[];
  coin: Mesh;
  isTrap: boolean;
  passed: boolean;
  coinCollected: boolean;
}

const PipeSystem = forwardRef<{
    movePipes: (delta: number, onPipePass: () => void) => void;
    segments: PipeSegment[];
}, { level: number; gameState: GameState }>((props, ref) => {
  const { level, gameState } = props;
  const groupRef = useRef<Group>(new Group());
  
  const config = useMemo(() => getLevelConfig(level), [level]);

  const pipeMaterial = useMemo(() => new MeshStandardMaterial({ color: config.color }), [config.color]);
  const pipeGeometry = useMemo(() => new CylinderGeometry(PIPE_RADIUS, PIPE_RADIUS, PIPE_BODY_HEIGHT, 16), []);
  
  const coinGeometry = useMemo(() => {
    const starShape = new Shape();
    const outerRadius = COIN_RADIUS;
    const innerRadius = outerRadius * 0.5;
    const points = 5;
    starShape.moveTo(0, outerRadius);
    for (let i = 1; i <= points * 2; i++) {
        const radius = i % 2 === 1 ? innerRadius : outerRadius;
        const angle = (i * Math.PI) / points;
        starShape.lineTo(Math.sin(angle) * radius, Math.cos(angle) * radius);
    }
    const extrudeSettings = { depth: COIN_HEIGHT, bevelEnabled: false };
    const geom = new ExtrudeGeometry(starShape, extrudeSettings);
    geom.center();
    // The rotation that made stars horizontal was removed.
    return geom;
  }, []);
  const goldMaterial = useMemo(() => new MeshStandardMaterial({ color: '#FFD700', emissive: '#B8860B' }), []);
  const trapMaterial = useMemo(() => new MeshStandardMaterial({ color: '#DC143C', emissive: '#8B0000' }), []);


  const pipeSegments: PipeSegment[] = useMemo(() => {
    return Array.from({ length: config.pipeCount }, () => {
      const topPipe = new Mesh(pipeGeometry, pipeMaterial);
      const bottomPipe = new Mesh(pipeGeometry, pipeMaterial);
      
      const isTrap = Math.random() < config.trapChance;
      const coin = new Mesh(coinGeometry, isTrap ? trapMaterial : goldMaterial);

      const pipeGroup = [topPipe, bottomPipe];
      
      const container = new Group();
      container.add(topPipe, bottomPipe, coin);

      return {
        group: container,
        pipes: pipeGroup,
        coin: coin,
        isTrap: isTrap,
        passed: false,
        coinCollected: false,
      };
    });
  }, [config, pipeGeometry, pipeMaterial, coinGeometry, goldMaterial, trapMaterial]);
  
  const resetPipe = useCallback((segment: PipeSegment, zPos: number) => {
      segment.group.position.z = zPos;
      segment.passed = false;
      segment.coinCollected = false;
      segment.coin.visible = true;
      
      const GAP_Y_RANGE = [-2 + config.gapHeight / 2, 6 - config.gapHeight / 2];
      const gapCenterY = GAP_Y_RANGE[0] + Math.random() * (GAP_Y_RANGE[1] - GAP_Y_RANGE[0]);
      
      segment.pipes[0].position.y = gapCenterY + config.gapHeight / 2 + PIPE_BODY_HEIGHT / 2;
      segment.pipes[1].position.y = gapCenterY - config.gapHeight / 2 - PIPE_BODY_HEIGHT / 2;
      segment.coin.position.y = gapCenterY;
  }, [config]);
  
  useEffect(() => {
    while (groupRef.current.children.length) {
      groupRef.current.remove(groupRef.current.children[0]);
    }
    
    const startOffset = config.gameSpeed * 4;
    pipeSegments.forEach((segment, i) => {
      groupRef.current.add(segment.group);
      resetPipe(segment, - (i * config.pipeSpacing) - startOffset);
    });
  }, [pipeSegments, config, gameState, resetPipe]);


  useImperativeHandle(ref, () => ({
    movePipes: (delta: number, onPipePass: () => void) => {
      pipeSegments.forEach(segment => {
        segment.group.position.z += config.gameSpeed * delta;
        if(segment.coin) {
          segment.coin.rotation.y += 2 * delta; // Spin the coin
        }
        
        if (!segment.passed && segment.group.position.z > 0) {
          segment.passed = true;
          onPipePass();
        }
      });
    },
    segments: pipeSegments,
  }));

  return <primitive object={groupRef.current} />;
});

export default PipeSystem;
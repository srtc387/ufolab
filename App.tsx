import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import Scene from './components/Scene';
import GameUI from './components/GameUI';
import { GameState } from './types';
import { useSounds } from './hooks/useSounds';
import { getLevelConfig, MAX_LEVELS } from './levelConfig';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('start');
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(6);
  const [starCoins, setStarCoins] = useState(0);
  const [pipesPassed, setPipesPassed] = useState(0);

  const { playSound } = useSounds();
  
  const flapRef = useRef<() => void>(() => {});

  const startGame = useCallback((startLevel = 1) => {
    setScore(0);
    setLives(6);
    setLevel(startLevel);
    setStarCoins(0);
    setPipesPassed(0);
    setGameState('ready');
  }, []);
  
  const handleStart = useCallback(() => startGame(1), [startGame]);
  const handleRestart = useCallback(() => startGame(1), [startGame]);

  const handleResume = useCallback(() => {
    setLives(6); // Reset lives
    setPipesPassed(0); // Reset progress for the level
    setGameState('ready'); // Get ready to play the current level again
  }, []);

  const handlePipePass = useCallback(() => {
    playSound('score');
    setScore(s => s + 1);
    setPipesPassed(p => {
      const newPipesPassed = p + 1;
      const config = getLevelConfig(level);
      if (config.pipeCount > 0 && newPipesPassed >= config.pipeCount) {
        playSound('levelComplete');
        setGameState('levelComplete');
      }
      return newPipesPassed;
    });
  }, [playSound, level]);
  
  const handleCoinCollect = useCallback(() => {
    playSound('coin');
    setScore(s => s + 5);
    setStarCoins(sc => {
      const newStarCoins = sc + 1;
      if (newStarCoins >= 25) {
        setLives(l => l + 1);
        playSound('lifeUp');
        return newStarCoins - 25;
      }
      return newStarCoins;
    });
  }, [playSound]);
  
  const handleTrapHit = useCallback(() => {
    playSound('trap');
    setScore(s => Math.max(0, s - 3));
  }, [playSound]);
  
  const handleCrash = useCallback(() => {
    playSound('crash');
    setLives(l => {
      const newLives = l - 1;
      if (newLives > 0) {
        setPipesPassed(0);
        setGameState('ready'); // Restart level
      } else {
        setGameState('gameOver');
      }
      return newLives;
    });
  }, [playSound]);

  const handleNextLevel = useCallback(() => {
    if (level >= MAX_LEVELS) {
      setGameState('victory');
    } else {
      setLevel(l => l + 1);
      setPipesPassed(0);
      setGameState('ready');
    }
  }, [level]);

  const handlePauseToggle = useCallback(() => {
    if (gameState === 'playing') {
      playSound('pause');
      setGameState('paused');
    } else if (gameState === 'paused') {
      playSound('pause');
      setGameState('playing');
    }
  }, [gameState, playSound]);

  const handleFlapSound = useCallback(() => {
    playSound('flap');
  }, [playSound]);

  const handleInput = useCallback(() => {
    if (gameState === 'ready') {
      setGameState('playing');
    }
    if (gameState === 'ready' || gameState === 'playing') {
      flapRef.current?.();
    }
  }, [gameState]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        handleInput();
      } else if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handlePauseToggle();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleInput, handlePauseToggle]);

  return (
    <>
      <GameUI 
        score={score}
        level={level}
        lives={lives}
        starCoins={starCoins}
        gameState={gameState} 
        onStart={handleStart}
        onRestart={handleRestart}
        onResume={handleResume}
        onNextLevel={handleNextLevel}
        onPause={handlePauseToggle}
      />
      <div id="canvas-container" onMouseDown={handleInput} onTouchStart={handleInput}>
        <Canvas shadows>
          <Scene
            gameState={gameState}
            setGameState={setGameState}
            level={level}
            onPipePass={handlePipePass}
            onCoinCollect={handleCoinCollect}
            onTrapHit={handleTrapHit}
            onCrash={handleCrash}
            onFlap={handleFlapSound}
            flapRef={flapRef}
          />
        </Canvas>
      </div>
    </>
  );
};

export default App;
import React, { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';

// ==========================================
// 1. NUMEROSITY COMPONENT
// ==========================================
const NumerosityGame = ({ onBack }) => {
  const [gameState, setGameState] = useState('start');
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [timeLeft, setTimeLeft] = useState(180);
  const [target, setTarget] = useState(0);
  const [operation, setOperation] = useState('+');
  const [bubbles, setBubbles] = useState([]);
  const [feedback, setFeedback] = useState(''); // 'correct', 'wrong'
  const [calcText, setCalcText] = useState('Select numbers...');

  const timerRef = useRef(null);

  const generateLevel = useCallback(() => {
    setFeedback('');
    let ops = ['+'];
    if (level > 2) ops.push('-');
    if (level > 5) ops.push('*');
    if (level > 8) ops.push('/');
    const op = ops[Math.floor(Math.random() * ops.length)];
    setOperation(op);

    // Logic Generation
    let winningNums = [];
    let t = 0;

    // Determine how many items needed (mostly 2, sometimes 3 for advanced add/mult)
    let numItems = 2;
    if ((op === '+' || op === '*') && level > 5 && Math.random() > 0.6) numItems = 3;

    if (op === '+') {
      t = Math.floor(Math.random() * (15 * level)) + 10;
      let r = t;
      for (let i = 0; i < numItems - 1; i++) {
        let p = Math.floor(Math.random() * (r - 2)) + 1;
        winningNums.push(p);
        r -= p;
      }
      winningNums.push(r);
    } else if (op === '-') {
      let A = Math.floor(Math.random() * (20 * level)) + 15;
      let B = Math.floor(Math.random() * (A - 5)) + 1;
      t = A - B; winningNums = [A, B];
    } else if (op === '*') {
      let A = Math.floor(Math.random() * 8) + 2;
      let B = Math.floor(Math.random() * 8) + 2;
      t = A * B; winningNums = [A, B];
    } else { // Divide
      let B = Math.floor(Math.random() * 9) + 2;
      t = Math.floor(Math.random() * 12) + 2;
      let A = B * t; winningNums = [A, B];
    }
    setTarget(t);

    // Distractors (Max 6 bubbles per your request)
    let pool = [...winningNums];
    let safe = 0;
    while (pool.length < 6 && safe < 100) {
      safe++;
      let base = winningNums[Math.floor(Math.random() * winningNums.length)];
      let noise = Math.floor(Math.random() * 12) - 6;
      let val = Math.abs(base + noise) || 1;
      if (!pool.includes(val)) pool.push(val);
    }
    pool.sort(() => Math.random() - 0.5);

    setBubbles(pool.map((v, i) => ({ id: i, val: v, selected: false })));
    setCalcText('Select numbers...');
  }, [level]);

  useEffect(() => {
    if (gameState === 'playing') {
      timerRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) { setGameState('finished'); return 0; }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [gameState]);

  // Check Match Logic
  useEffect(() => {
    if (gameState !== 'playing') return;
    const sel = bubbles.filter(b => b.selected);
    const vals = sel.map(b => b.val);
    if (vals.length === 0) { setCalcText('Select numbers...'); return; }

    // Calculate
    let res = 0;
    if (operation === '+') res = vals.reduce((a, b) => a + b, 0);
    else if (operation === '*') res = vals.reduce((a, b) => a * b, 1);
    else if (operation === '-') res = vals.length === 2 ? Math.abs(vals[0] - vals[1]) : vals[0];
    else if (operation === '/') res = vals.length === 2 ? (vals[0] % vals[1] === 0 ? vals[0] / vals[1] : vals[1] / vals[0]) : vals[0];

    setCalcText(`${vals.join(` ${operation} `)} = ${isNaN(res) ? '?' : res}`);

    // Validate
    if (res === target) {
      if ((operation === '-' || operation === '/') && vals.length !== 2) return;
      setFeedback('correct');
      setScore(s => s + 100 + (level * 10));
      setTimeout(() => { setLevel(l => l + 1); }, 500);
    } else if ((operation === '+' || operation === '*') && res > target) {
      handleFail();
    } else if ((operation === '-' || operation === '/') && vals.length >= 2 && res !== target) {
      handleFail();
    }
  }, [bubbles, target, operation, gameState, level]);

  useEffect(() => { if (gameState === 'playing') generateLevel(); }, [level, gameState, generateLevel]);

  const handleFail = () => {
    setFeedback('wrong');
    setTimeout(() => {
      setFeedback('');
      setBubbles(prev => prev.map(b => ({ ...b, selected: false })));
    }, 500);
  };

  const handleStart = () => { setScore(0); setLevel(1); setTimeLeft(180); setGameState('playing'); generateLevel(); };

  return (
    <div className="game-wrapper">
      <div className="game-header">
        <button className="btn-back" onClick={onBack}>&larr; MENU</button>
        <div className="stat-box"><span className="label">Score</span><span className="value">{score}</span></div>
        <div className="stat-box"><span className="label">Time</span><span className="value">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span></div>
      </div>

      <div className="numerosity-board">
        <div className={`challenge-card ${feedback}`}>
          <div style={{ fontSize: '3rem', fontWeight: 'bold', display: 'flex', justifyContent: 'center', gap: '15px', alignItems: 'center' }}>
            <div style={{ background: '#1a1a1a', color: '#F2F0E6', width: '50px', height: '50px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>{operation}</div>
            {target}
          </div>
          <div style={{ marginTop: '10px', fontWeight: 'bold', opacity: 0.6 }}>{calcText}</div>
        </div>
        <div className="bubbles-grid">
          {bubbles.map(b => (
            <div key={b.id} className={`bubble ${b.selected ? 'selected' : ''}`}
              onClick={() => { if (feedback === '') setBubbles(prev => prev.map(x => x.id === b.id ? { ...x, selected: !x.selected } : x)) }}>
              {b.val}
            </div>
          ))}
        </div>
      </div>

      {gameState === 'start' && <div className="overlay"><h1>Numerosity</h1><button className="btn-primary" onClick={handleStart}>START</button></div>}
      {gameState === 'finished' && <div className="overlay"><h1>Finished</h1><p>Score: {score}</p><button className="btn-primary" onClick={handleStart}>RETRY</button></div>}
    </div>
  );
};

// ==========================================
// 2. SHAPE DANCE COMPONENT
// ==========================================
const ShapeDanceGame = ({ onBack }) => {
  const [gameState, setGameState] = useState('start');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(180);
  const [level, setLevel] = useState(1);
  const [tiles, setTiles] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);

  const requestRef = useRef();
  const tileRefs = useRef({});
  const physicsRef = useRef({});

  // --- PHYSICS ENGINE ---
  const animate = useCallback(() => {
    // Only animate if we are playing and physics data exists
    if (gameState !== 'playing') return;

    Object.keys(physicsRef.current).forEach(id => {
      const p = physicsRef.current[id];
      const el = tileRefs.current[id];

      if (p && el) {
        // Move
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;

        // We use window.innerWidth to ensure we don't fly off screen
        const boundsX = window.innerWidth - 120;
        const boundsY = (window.innerHeight * 0.8) - 120; // 80vh height approx

        if (p.x <= 0 || p.x >= boundsX) p.vx *= -1;
        if (p.y <= 0 || p.y >= boundsY) p.vy *= -1;

        // Apply to DOM
        el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.r}deg)`;
      }
    });

    requestRef.current = requestAnimationFrame(animate);
  }, [gameState]);

  // --- GAME LOOP & TIMER ---
  useEffect(() => {
    if (gameState === 'playing') {
      // Start the loop
      requestRef.current = requestAnimationFrame(animate);

      // Start the timer
      const timer = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            setGameState('finished');
            return 0;
          }
          return t - 1;
        });
      }, 1000);

      return () => {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
        clearInterval(timer);
      };
    }
  }, [gameState, animate]);

  // --- LEVEL GENERATION ---
  const generateLevelData = useCallback((currentLevel) => {
    setSelectedIds([]);

    // 1. Config
    const numTiles = Math.min(6 + currentLevel, 12);
    const shapes = ['circle', 'square', 'triangle'];
    const colors = ['#1a1a1a', '#c0392b', '#4a6fa5']; // Black, Red, Blue

    // 2. Target Pattern
    const createPattern = () => Array(9).fill(null).map(() =>
      Math.random() > 0.4 ? { s: shapes[Math.floor(Math.random() * 3)], c: colors[Math.floor(Math.random() * 3)] } : null
    );
    const targetPat = createPattern();

    // 3. Builders
    const newTiles = [];
    const newPhysics = {};
    const boundsX = window.innerWidth - 150;
    const boundsY = (window.innerHeight * 0.8) - 150;

    const addTile = (id, pat, type) => {
      newTiles.push({ id, pattern: pat, type });
      newPhysics[id] = {
        x: Math.random() * boundsX,
        y: Math.random() * boundsY,
        vx: (Math.random() - 0.5) * (1.5 + currentLevel * 0.2),
        vy: (Math.random() - 0.5) * (1.5 + currentLevel * 0.2),
        r: Math.random() * 360,
        vr: (Math.random() - 0.5) * 2
      };
    };

    // 4. Create Match Pair
    addTile('t1', targetPat, 'match');
    addTile('t2', targetPat, 'match');

    // 5. Create Distractors
    for (let i = 0; i < numTiles - 2; i++) {
      let distPat = JSON.parse(JSON.stringify(targetPat));
      let changed = false;
      let safety = 0;

      // Mutate at least one slot
      while (!changed && safety < 50) {
        safety++;
        const idx = Math.floor(Math.random() * 9);
        const newShape = shapes[Math.floor(Math.random() * 3)];
        const newColor = colors[Math.floor(Math.random() * 3)];

        if (!distPat[idx] || distPat[idx].s !== newShape || distPat[idx].c !== newColor) {
          distPat[idx] = { s: newShape, c: newColor };
          changed = true;
        }
      }
      addTile(`d${i}`, distPat, 'dist');
    }

    // 6. Update State & Refs
    physicsRef.current = newPhysics;
    setTiles(newTiles);
  }, []); 

  // --- HANDLERS ---
  const handleStart = () => {
    setScore(0);
    setLevel(1);
    setTimeLeft(180);

    // Generate data BEFORE switching view to ensure tiles exist
    generateLevelData(1);
    setGameState('playing');
  };

  const handleNextLevel = () => {
    const nextLevel = level + 1;
    setLevel(nextLevel);
    generateLevelData(nextLevel);
  };

  const handleTileClick = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(prev => prev.filter(i => i !== id));
      return;
    }

    const newSel = [...selectedIds, id];
    setSelectedIds(newSel);

    if (newSel.length === 2) {
      const t1 = tiles.find(t => t.id === newSel[0]);
      const t2 = tiles.find(t => t.id === newSel[1]);

      if (t1.type === 'match' && t2.type === 'match') {
        // Correct
        setScore(s => s + 100 * level);
        setTimeout(() => handleNextLevel(), 200);
      } else {
        // Wrong
        setScore(s => Math.max(0, s - 50));
        setTimeout(() => setSelectedIds([]), 500);
      }
    }
  };

  return (
    <div className="game-wrapper" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* Header */}
      <div className="game-header">
        <button className="btn-back" onClick={onBack}>&larr; MENU</button>
        <div className="stat-box"><span className="label">Score</span><span className="value">{score}</span></div>
        <div className="stat-box"><span className="label">Level</span><span className="value">{level}</span></div>
        <div className="stat-box"><span className="label">Time</span><span className="value">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span></div>
      </div>

      <div className="shape-stage" style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: 'rgba(0,0,0,0.02)'
      }}>
        {tiles.map(tile => (
          <div
            key={tile.id}
            ref={el => (tileRefs.current[tile.id] = el)}
            className={`tile ${selectedIds.includes(tile.id) ? 'selected' : ''}`}
            onClick={() => handleTileClick(tile.id)}
            // CRITICAL FIX: Ensure tiles have initial position
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              willChange: 'transform'
            }}
          >
            {tile.pattern.map((p, i) => (
              <div key={i} className="cell">
                {p && (
                  <div
                    className={`shape ${p.s}`}
                    style={p.s === 'triangle' ? { borderBottomColor: p.c } : { backgroundColor: p.c }}
                  />
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      {gameState === 'start' && (
        <div className="overlay">
          <h1>Shape Dance</h1>
          <p style={{ marginBottom: '20px' }}>Find the 2 identical squares.</p>
          <button className="btn-primary" onClick={handleStart}>START</button>
        </div>
      )}

      {gameState === 'finished' && (
        <div className="overlay">
          <h1>Finished</h1>
          <p>Final Score: {score}</p>
          <button className="btn-primary" onClick={() => setGameState('start')}>MENU</button>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 3. MAIN MENU / CONTROLLER
// ==========================================
function App() {
  const [view, setView] = useState('menu'); // 'menu', 'numerosity', 'shapedance'

  if (view === 'numerosity') return <NumerosityGame onBack={() => setView('menu')} />;
  if (view === 'shapedance') return <ShapeDanceGame onBack={() => setView('menu')} />;

  return (
    <div className="app-container">
      <div className="menu-container">
        <div className="menu-title">Assessment<br />Prep</div>
        <div className="menu-grid">
          <div className="menu-card" onClick={() => setView('numerosity')}>
            <div className="menu-icon">∑</div>
            <div className="menu-label">Numerosity</div>
          </div>
          <div className="menu-card" onClick={() => setView('shapedance')}>
            <div className="menu-icon">▞</div>
            <div className="menu-label">Shape Dance</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
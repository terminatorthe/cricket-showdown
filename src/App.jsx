import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const SHOTS = [
  { id: "drive", label: "Cover drive", key: "1", direction: -0.42, loft: 0.12, power: 1.0 },
  { id: "straight", label: "Straight", key: "2", direction: 0, loft: 0.16, power: 1.04 },
  { id: "pull", label: "Pull shot", key: "3", direction: 0.62, loft: 0.28, power: 1.08 },
  { id: "loft", label: "Lofted", key: "4", direction: 0.08, loft: 0.72, power: 1.18 },
];

function CricketScene({ sceneApiRef, onBallState }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#91b8c1");
    scene.fog = new THREE.Fog("#91b8c1", 38, 100);

    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 180);
    camera.position.set(0, 10, 26);
    camera.lookAt(0, 1.4, -3);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe8f5ff, 0x315c36, 2.0));
    const sun = new THREE.DirectionalLight(0xfff0d5, 3.1);
    sun.position.set(-12, 22, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(48, 80),
      new THREE.MeshStandardMaterial({ color: "#367b43", roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.06;
    ground.receiveShadow = true;
    scene.add(ground);

    // Mown outfield rings.
    for (let i = 0; i < 7; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(13 + i * 4.2, 13.25 + i * 4.2, 96),
        new THREE.MeshBasicMaterial({ color: i % 2 ? "#3d8548" : "#438b4d", side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.035 + i * 0.0005;
      scene.add(ring);
    }

    const pitch = new THREE.Mesh(
      new THREE.BoxGeometry(3.3, 0.12, 22),
      new THREE.MeshStandardMaterial({ color: "#c8a77a", roughness: 1 })
    );
    pitch.position.set(0, 0.02, -3);
    pitch.receiveShadow = true;
    scene.add(pitch);

    const creaseMaterial = new THREE.MeshBasicMaterial({ color: "#fff4dd" });
    [-12.7, 6.7].forEach((z) => {
      const line = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.025, 0.08), creaseMaterial);
      line.position.set(0, 0.11, z);
      scene.add(line);
    });

    // Far boundary rope.
    const boundary = new THREE.Mesh(
      new THREE.TorusGeometry(37, 0.13, 8, 160),
      new THREE.MeshStandardMaterial({ color: "#f1eee1", roughness: 0.7 })
    );
    boundary.rotation.x = Math.PI / 2;
    boundary.position.y = 0.12;
    scene.add(boundary);

    // Simple stadium seating and floodlight pylons.
    for (let side of [-1, 1]) {
      const stand = new THREE.Mesh(
        new THREE.BoxGeometry(7, 3.4, 42),
        new THREE.MeshStandardMaterial({ color: side < 0 ? "#526c78" : "#697d83", roughness: 0.9 })
      );
      stand.position.set(side * 43, 1.1, -2);
      scene.add(stand);
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 18, 8),
        new THREE.MeshStandardMaterial({ color: "#46545a", metalness: 0.5, roughness: 0.5 })
      );
      pole.position.set(side * 39, 9, -17);
      scene.add(pole);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.7, 0.5),
        new THREE.MeshStandardMaterial({ color: "#fff2c8", emissive: "#fff0c0", emissiveIntensity: 0.4 })
      );
      lamp.position.set(side * 39, 18.1, -17);
      scene.add(lamp);
    }

    function makePerson(x, z, color, scale = 1) {
      const group = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.32 * scale, 0.8 * scale, 4, 8),
        new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
      );
      body.position.y = 1.0 * scale;
      body.castShadow = true;
      group.add(body);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.25 * scale, 12, 10),
        new THREE.MeshStandardMaterial({ color: "#c98f68" })
      );
      head.position.y = 1.72 * scale;
      group.add(head);
      group.position.set(x, 0, z);
      scene.add(group);
      return group;
    }

    const bowler = makePerson(0, -12.5, "#e8e8e8", 1.05);
    bowler.rotation.y = Math.PI;
    const batter = makePerson(0, 6.0, "#183d71", 1.05);

    // Stumps at both ends.
    function addStumps(z) {
      for (let x of [-0.25, 0, 0.25]) {
        const stump = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 0.85, 8),
          new THREE.MeshStandardMaterial({ color: "#f3dfad" })
        );
        stump.position.set(x, 0.54, z);
        stump.castShadow = true;
        scene.add(stump);
      }
      const bail = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.07, 0.1),
        new THREE.MeshStandardMaterial({ color: "#f3dfad" })
      );
      bail.position.set(0, 0.99, z);
      scene.add(bail);
    }
    addStumps(-13.1);
    addStumps(6.7);

    // Bat pivots around the batter's hands.
    const batPivot = new THREE.Group();
    batPivot.position.set(0.45, 1.0, 5.5);
    scene.add(batPivot);
    const bat = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.5, 0.12),
      new THREE.MeshStandardMaterial({ color: "#d8b477", roughness: 0.65 })
    );
    bat.position.set(0.15, 0.58, 0);
    bat.rotation.z = -0.15;
    bat.castShadow = true;
    batPivot.add(bat);

    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 24, 18),
      new THREE.MeshStandardMaterial({ color: "#a91e28", roughness: 0.42 })
    );
    ball.castShadow = true;
    scene.add(ball);

    const seam = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.012, 6, 28),
      new THREE.MeshBasicMaterial({ color: "#f1d4c5" })
    );
    seam.scale.set(1, 1, 0.45);
    ball.add(seam);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.55, 24),
      new THREE.MeshBasicMaterial({ color: "#18301b", transparent: true, opacity: 0.25 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    scene.add(shadow);

    let ballMode = "idle";
    let ballPosition = new THREE.Vector3(0.15, 1.25, -11.4);
    let ballVelocity = new THREE.Vector3();
    let elapsed = 0;
    let shotTrail = [];
    let trailLine = null;
    let shotResult = null;
    let lastFrame = performance.now();
    let swingTime = 0;
    let swinging = false;
    let animationId;

    function resetBall() {
      ballMode = "delivery";
      elapsed = 0;
      ballPosition.set((Math.random() - 0.5) * 0.5, 1.35 + Math.random() * 0.25, -11.4);
      ballVelocity.set((Math.random() - 0.5) * 0.3, 1.1 + Math.random() * 0.2, 9.5 + Math.random() * 1.2);
      ball.position.copy(ballPosition);
      shadow.position.x = ballPosition.x;
      shadow.position.z = ballPosition.z;
      shotResult = null;
      onBallState({ mode: "delivery", label: "Ball incoming" });
    }

    function swing(shot) {
      if (ballMode !== "delivery") return false;
      // Contact window is intentionally tied to the ball reaching the striker.
      const contactZ = 4.2;
      const timeToContact = (contactZ - ballPosition.z) / Math.max(ballVelocity.z, 0.01);
      if (timeToContact < -0.04 || timeToContact > 0.42) return false;
      const contact = ballPosition.clone().add(ballVelocity.clone().multiplyScalar(Math.max(0, timeToContact)));
      if (contact.y < 0.42 || contact.y > 2.5) return false;

      ballPosition.copy(contact);
      const speed = ballVelocity.length();
      const direction = shot.direction;
      const launchSpeed = (17.5 + speed * 0.42) * shot.power;
      ballVelocity.set(
        Math.sin(direction) * launchSpeed,
        4.0 + shot.loft * 11.5,
        -Math.cos(direction) * launchSpeed
      );
      ballMode = "hit";
      elapsed = 0;
      swinging = true;
      swingTime = 0;
      shotTrail = [ballPosition.clone()];
      onBallState({ mode: "hit", label: "Clean contact!" });
      return true;
    }

    function updateShot(dt) {
      if (ballMode !== "delivery" && ballMode !== "hit") return;
      elapsed += dt;
      ballPosition.addScaledVector(ballVelocity, dt);
      if (ballMode === "hit") {
        ballVelocity.y -= 9.81 * dt;
        // Ground bounce with energy loss and horizontal turf friction.
        if (ballPosition.y < 0.2 && ballVelocity.y < 0) {
          ballPosition.y = 0.2;
          ballVelocity.y *= -0.42;
          ballVelocity.x *= 0.82;
          ballVelocity.z *= 0.82;
          if (Math.abs(ballVelocity.y) < 1.0) ballVelocity.y = 0;
        }
        shotTrail.push(ballPosition.clone());
        if (shotTrail.length > 30) shotTrail.shift();
        if (ballPosition.length() > 39 || elapsed > 5.5 || (Math.abs(ballVelocity.x) + Math.abs(ballVelocity.z) < 1.2 && ballPosition.y <= 0.21)) {
          const distance = Math.sqrt(ballPosition.x ** 2 + ballPosition.z ** 2);
          const runs = distance > 37 ? 6 : distance > 22 ? 4 : distance > 14 ? 3 : distance > 8 ? 2 : 1;
          shotResult = { runs, distance: Math.round(distance) };
          ballMode = "settled";
          onBallState({ mode: "settled", label: runs === 6 ? "SIX!" : runs === 4 ? "FOUR!" : `${runs} run${runs > 1 ? "s" : ""}`, result: shotResult });
        }
      } else if (ballPosition.z > 7.2 || elapsed > 2.4) {
        ballMode = "missed";
        onBallState({ mode: "missed", label: "Dot ball" });
      }
      ball.position.copy(ballPosition);
      shadow.position.set(ballPosition.x, 0.015, ballPosition.z);
      shadow.scale.setScalar(Math.max(0.35, 1.1 - ballPosition.y * 0.18));
    }

    function animate(now) {
      animationId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastFrame) / 1000, 0.035);
      lastFrame = now;
      updateShot(dt);
      if (swinging) {
        swingTime += dt;
        const t = Math.min(swingTime / 0.34, 1);
        batPivot.rotation.z = -Math.sin(t * Math.PI) * 1.55;
        if (t >= 1) {
          swinging = false;
          batPivot.rotation.z = 0;
        }
      }
      renderer.render(scene, camera);
    }

    function resize() {
      const width = host.clientWidth;
      const height = host.clientHeight;
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    resetBall();
    animate(performance.now());

    sceneApiRef.current = {
      swing,
      nextBall: () => {
        if (ballMode === "delivery" || ballMode === "hit") return false;
        resetBall();
        return true;
      },
      getMode: () => ballMode,
    };

    return () => {
      cancelAnimationFrame(animationId);
      observer.disconnect();
      renderer.dispose();
      host.removeChild(renderer.domElement);
      sceneApiRef.current = null;
    };
  }, [sceneApiRef, onBallState]);

  return <div className="scene" ref={hostRef} />;
}

export default function App() {
  const sceneApiRef = useRef(null);
  const [score, setScore] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [balls, setBalls] = useState(0);
  const [status, setStatus] = useState({ mode: "delivery", label: "Ball incoming" });
  const [selectedShot, setSelectedShot] = useState(SHOTS[1].id);
  const [message, setMessage] = useState("Watch the ball. Time your shot.");
  const [lastRuns, setLastRuns] = useState(null);

  const handleBallState = (next) => {
    setStatus(next);
    if (next.mode === "settled" || next.mode === "missed") {
      setBalls((value) => value + 1);
      if (next.mode === "settled") {
        setScore((value) => value + next.result.runs);
        setLastRuns(next.result.runs);
      } else {
        setLastRuns(0);
      }
    }
  };

  const playShot = (shotId = selectedShot) => {
    const shot = SHOTS.find((item) => item.id === shotId);
    if (!sceneApiRef.current) return;
    const hit = sceneApiRef.current.swing(shot);
    setMessage(hit ? `${shot.label} — sweet timing!` : "Too early or too late — watch the ball closely.");
  };

  const nextBall = () => {
    if (sceneApiRef.current?.nextBall()) {
      setMessage("New delivery. Pick your shot and time it.");
      setLastRuns(null);
    }
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.repeat) return;
      if (["1", "2", "3", "4"].includes(event.key)) {
        const shot = SHOTS[Number(event.key) - 1];
        setSelectedShot(shot.id);
      }
      if (event.code === "Space") {
        event.preventDefault();
        playShot();
      }
      if (event.key.toLowerCase() === "n") nextBall();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const overs = `${Math.floor(balls / 6)}.${balls % 6}`;

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">C</span><span>CRICKET <b>SHOWDOWN</b></span></a>
        <div className="match-tag"><span className="live-dot" /> PRACTICE ARENA</div>
        <div className="top-actions"><span className="difficulty">PRO MODE</span><button className="reset-button" onClick={() => window.location.reload()}>↻ Reset</button></div>
      </header>

      <section className="score-strip">
        <div className="team-block"><span className="team-flag">🏏</span><div><strong>YOUR XI</strong><small>Batting innings</small></div></div>
        <div className="score-main"><strong>{score}<em>/{wickets}</em></strong><span>{overs} OVERS</span></div>
        <div className="score-side"><span>THIS BALL</span><strong>{lastRuns === null ? "—" : lastRuns === 0 ? "·" : `+${lastRuns}`}</strong></div>
        <div className="score-side"><span>RUN RATE</span><strong>{balls ? (score / (balls / 6)).toFixed(1) : "0.0"}</strong></div>
        <div className="score-side"><span>TO WIN</span><strong>—</strong></div>
      </section>

      <section className="game-layout">
        <div className="arena-panel">
          <div className="arena-heading"><div><span className="eyebrow">THE MAIN EVENT</span><h1>Take guard.</h1></div><div className="arena-status"><span className="live-dot" /> {status.label}</div></div>
          <div className="scene-wrap">
            <CricketScene sceneApiRef={sceneApiRef} onBallState={handleBallState} />
            <div className="scene-overlay overlay-left"><span>STADIUM VIEW</span><small>3D MATCH ENGINE</small></div>
            <div className="scene-overlay overlay-right"><span>PACE</span><strong>92 <small>KM/H</small></strong></div>
            <div className="scene-hint">SPACE <span>·</span> SWING</div>
          </div>
          <div className="arena-footer"><span><i className="legend-ball" /> BALL TRACKING</span><span><i className="legend-pitch" /> PITCH</span><span>USE 1–4 TO SELECT A SHOT</span></div>
        </div>

        <aside className="controls-panel">
          <div className="panel-heading"><div><span className="eyebrow">BATTING CONTROLS</span><h2>Choose your shot</h2></div><span className="control-icon">⌁</span></div>
          <p className="panel-copy">Read the delivery and pick the right stroke. Timing is everything.</p>
          <div className="shot-list">
            {SHOTS.map((shot) => (
              <button key={shot.id} className={`shot-option ${selectedShot === shot.id ? "selected" : ""}`} onClick={() => setSelectedShot(shot.id)}>
                <span className="shot-key">{shot.key}</span><span className="shot-name">{shot.label}</span><span className="shot-arrow">↗</span>
              </button>
            ))}
          </div>
          <button className="swing-button" onClick={() => playShot()}><span>⚡</span> PLAY SHOT <kbd>SPACE</kbd></button>
          <button className="next-button" onClick={nextBall} disabled={status.mode === "delivery" || status.mode === "hit"}>NEXT DELIVERY <span>→</span></button>
          <div className="feedback"><span className="feedback-icon">◈</span><span>{message}</span></div>
          <div className="controls-help"><span>KEYBOARD</span><p><kbd>1–4</kbd> Select shot <kbd>SPACE</kbd> Swing <kbd>N</kbd> Next ball</p></div>
        </aside>
      </section>
      <footer className="bottom-note"><span>CRICKET SHOWDOWN <b>•</b> BUILT FOR THE LOVE OF THE GAME</span><span>PHYSICS-BASED BALL FLIGHT <b>·</b> EARLY ACCESS</span></footer>
    </main>
  );
}
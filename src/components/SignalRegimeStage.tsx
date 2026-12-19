'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { BriefingReport, SignalsSnapshot } from '@/types';

type NodeId = 'BTC' | 'ETH' | 'SOL' | 'FED_FX' | 'ODDS';

interface SignalNodeMeta {
  id: NodeId;
  label: string;
  position: [number, number, number];
  colorHex: string;
  observed: string;
  interpretation: string;
}

interface SignalRegimeStageProps {
  signals: SignalsSnapshot | null;
  briefing: BriefingReport | null;
}

function getSentimentColor(changePct: number | null | undefined): string {
  if (changePct === null || changePct === undefined) return '#8f88ff';
  return changePct >= 0 ? '#34d399' : '#fb7185';
}

function isMotionPausedNow(): boolean {
  if (typeof window === 'undefined') return false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paused = document.body.classList.contains('pause-ambient-motion');
  return reduced || paused;
}

export function SignalRegimeStage({ signals, briefing }: SignalRegimeStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<NodeId>('BTC');
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [projectedPt, setProjectedPt] = useState<{ x: number; y: number; w: number }>({
    x: 220,
    y: 110,
    w: 560,
  });

  const nodes = useMemo<SignalNodeMeta[]>(() => {
    const btc = signals?.crypto.assets.find((a) => a.symbol === 'BTC-USD');
    const eth = signals?.crypto.assets.find((a) => a.symbol === 'ETH-USD');
    const sol = signals?.crypto.assets.find((a) => a.symbol === 'SOL-USD');
    const eurusd = signals?.fx.pairs.find((p) => p.pair === 'EUR/USD');
    const topMarket = signals?.predictions.markets[0];

    return [
      {
        id: 'BTC',
        label: 'BTC-USD',
        position: [-2.1, 0.35, 0.2],
        colorHex: getSentimentColor(btc?.change24hPct),
        observed: btc?.price
          ? `$${btc.price.toLocaleString('en-US', { maximumFractionDigits: 2 })} (${
              btc.change24hPct !== null ? `${btc.change24hPct >= 0 ? '+' : ''}${btc.change24hPct.toFixed(2)}%` : '—'
            } 24h)`
          : 'Coinbase BTC-USD awaiting sync',
        interpretation:
          briefing?.summary.interpretations[0] ??
          'Primary liquidity & risk-regime anchor across 24/7 spot venues.',
      },
      {
        id: 'ETH',
        label: 'ETH-USD',
        position: [-0.9, -0.55, 0.8],
        colorHex: getSentimentColor(eth?.change24hPct),
        observed: eth?.price
          ? `$${eth.price.toLocaleString('en-US', { maximumFractionDigits: 2 })} (${
              eth.change24hPct !== null ? `${eth.change24hPct >= 0 ? '+' : ''}${eth.change24hPct.toFixed(2)}%` : '—'
            } 24h)`
          : 'Coinbase ETH-USD awaiting sync',
        interpretation:
          briefing?.confidence.agreementScore ??
          'Tracks beta alignment or divergence against BTC-USD spot.',
      },
      {
        id: 'SOL',
        label: 'SOL-USD',
        position: [0.35, 0.65, -0.4],
        colorHex: getSentimentColor(sol?.change24hPct),
        observed: sol?.price
          ? `$${sol.price.toLocaleString('en-US', { maximumFractionDigits: 2 })} (${
              sol.change24hPct !== null ? `${sol.change24hPct >= 0 ? '+' : ''}${sol.change24hPct.toFixed(2)}%` : '—'
            } 24h)`
          : 'Coinbase SOL-USD awaiting sync',
        interpretation: 'High-beta spot gauge for risk-on / risk-off rotation.',
      },
      {
        id: 'FED_FX',
        label: 'FED / FX',
        position: [1.45, -0.35, 0.55],
        colorHex: signals?.fx.status === 'live' ? '#8f88ff' : '#f59e0b',
        observed: eurusd?.rate
          ? `EUR/USD ${eurusd.rate.toFixed(4)} (ECB ref ${eurusd.referenceDate ?? 'latest'}) · ${
              signals?.macro.headlines.length ?? 0
            } RSS items`
          : 'ECB daily FX & Fed RSS awaiting sync',
        interpretation:
          'Daily ECB reference fix cannot prove intraday co-movement with 24/7 crypto.',
      },
      {
        id: 'ODDS',
        label: 'POLYMARKET',
        position: [2.3, 0.45, -0.25],
        colorHex: signals?.predictions.status === 'live' ? '#3a2bff' : '#f59e0b',
        observed: topMarket
          ? `${topMarket.yesProbability ?? '—'}% Yes — ${topMarket.question.slice(0, 62)}${
              topMarket.question.length > 62 ? '…' : ''
            }`
          : 'Polymarket macro contracts awaiting sync',
        interpretation:
          'Forward-looking event-contract pricing for FOMC rate path, CPI, and recession risk.',
      },
    ];
  }, [signals, briefing]);

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const selectedIdRef = useRef<NodeId>(selectedId);
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      requestAnimationFrame(() => setWebglUnavailable(true));
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 220;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50);
    camera.position.set(0, 0.25, 6.2);

    const ambientLight = new THREE.AmbientLight('#f4f0e8', 0.9);
    scene.add(ambientLight);
    const pointLight = new THREE.PointLight('#8f88ff', 2.2, 20);
    pointLight.position.set(2, 3, 4);
    scene.add(pointLight);

    const group = new THREE.Group();
    scene.add(group);

    // Subtle orbital ring
    const ringGeo = new THREE.TorusGeometry(2.35, 0.008, 12, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#f4f0e8',
      transparent: true,
      opacity: 0.14,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.42;
    group.add(ring);

    const meshes: Array<{ id: NodeId; mesh: THREE.Mesh; basePos: THREE.Vector3 }> = [];
    const sphereGeo = new THREE.SphereGeometry(0.22, 28, 28);

    nodes.forEach((n) => {
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(n.colorHex),
        emissive: new THREE.Color(n.colorHex),
        emissiveIntensity: n.id === selectedIdRef.current ? 0.55 : 0.2,
        roughness: 0.25,
        metalness: 0.35,
      });
      const mesh = new THREE.Mesh(sphereGeo, mat);
      const basePos = new THREE.Vector3(...n.position);
      mesh.position.copy(basePos);
      mesh.userData.nodeId = n.id;
      group.add(mesh);
      meshes.push({ id: n.id, mesh, basePos });
    });

    // Connecting lines between consecutive nodes
    const linePoints = nodes.map((n) => new THREE.Vector3(...n.position));
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    const lineMat = new THREE.LineBasicMaterial({
      color: '#f4f0e8',
      transparent: true,
      opacity: 0.16,
    });
    const linkLine = new THREE.Line(lineGeo, lineMat);
    group.add(linkLine);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(meshes.map((m) => m.mesh));
      if (hits.length > 0) {
        const id = hits[0].object.userData.nodeId as NodeId | undefined;
        if (id) setSelectedId(id);
      }
    };

    renderer.domElement.addEventListener('click', handleClick);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 220;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const targetLook = new THREE.Vector3();
    const currentLook = new THREE.Vector3();
    const clock = new THREE.Clock();

    const renderFrame = () => {
      const paused = isMotionPausedNow();
      const t = paused ? 0 : clock.getElapsedTime();

      if (!paused) {
        group.rotation.y = Math.sin(t * 0.25) * 0.12;
      }

      meshes.forEach((item, idx) => {
        const isSel = item.id === selectedIdRef.current;
        const floatY = paused ? 0 : Math.sin(t * 1.4 + idx * 1.1) * 0.06;
        item.mesh.position.set(item.basePos.x, item.basePos.y + floatY, item.basePos.z);
        const targetScale = isSel ? 1.32 : 0.95;
        item.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), paused ? 1 : 0.12);
        const mat = item.mesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = isSel ? 0.65 : 0.2;
      });

      const activeMesh = meshes.find((m) => m.id === selectedIdRef.current) ?? meshes[0];
      activeMesh.mesh.getWorldPosition(targetLook);
      currentLook.lerp(targetLook, paused ? 1 : 0.1);

      const targetCamPos = new THREE.Vector3(currentLook.x * 0.35, currentLook.y * 0.35 + 0.2, 5.8);
      camera.position.lerp(targetCamPos, paused ? 1 : 0.08);
      camera.lookAt(currentLook.x * 0.25, currentLook.y * 0.25, 0);

      renderer.render(scene, camera);

      // Project active node to 2D for SVG leader-line
      const projected = targetLook.clone().project(camera);
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 220;
      const px = Math.max(24, Math.min(w - 24, ((projected.x + 1) / 2) * w));
      const py = Math.max(24, Math.min(h - 24, ((-projected.y + 1) / 2) * h));
      setProjectedPt((prev) =>
        Math.abs(prev.x - px) > 1.5 || Math.abs(prev.y - py) > 1.5 || prev.w !== w
          ? { x: px, y: py, w }
          : prev
      );

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('click', handleClick);
      window.removeEventListener('resize', handleResize);
      sphereGeo.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      meshes.forEach((m) => (m.mesh.material as THREE.Material).dispose());
      renderer.dispose();
    };
  }, [nodes]);

  return (
    <section
      data-section-label="03 — SIGNAL REGIME STAGE"
      aria-label="Signal Regime 3D Stage"
      className="editorial-panel relative overflow-hidden rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
        <div>
          <p className="section-index">03 — SIGNAL REGIME STAGE</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Select an orbital node to inspect Observed vs. Interpretation telemetry
          </p>
        </div>

        {/* Accessible node selector pills */}
        <div role="group" aria-label="Signal regime nodes" className="flex flex-wrap gap-1.5">
          {nodes.map((n) => {
            const active = n.id === selectedId;
            return (
              <button
                key={n.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedId(n.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono-tabular text-[10px] uppercase tracking-wider transition-colors ${
                  active
                    ? 'border-[#3a2bff] bg-[#3a2bff]/25 text-[var(--text-primary)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: n.colorHex }}
                  aria-hidden="true"
                />
                <span>{n.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
        {/* 3D Canvas or SVG Fallback */}
        <div className="relative h-52 w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-base)]/80 lg:col-span-7">
          {webglUnavailable ? (
            <div className="flex h-full items-center justify-around px-4">
              {nodes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedId(n.id)}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border font-mono-tabular text-[10px] ${
                    n.id === selectedId
                      ? 'border-[#3a2bff] bg-[#3a2bff]/30 text-white'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-secondary)]'
                  }`}
                >
                  {n.id}
                </button>
              ))}
            </div>
          ) : (
            <>
              <div
                ref={containerRef}
                className="h-full w-full cursor-pointer"
                aria-hidden="true"
              />
              {/* SVG Leader-Line Overlay */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <circle
                  cx={projectedPt.x}
                  cy={projectedPt.y}
                  r="5"
                  fill="none"
                  stroke="#8f88ff"
                  strokeWidth="1.5"
                />
                <polyline
                  points={`${projectedPt.x.toFixed(1)},${projectedPt.y.toFixed(1)} ${Math.min(projectedPt.x + 36, projectedPt.w).toFixed(1)},${Math.max(projectedPt.y - 24, 18).toFixed(1)} ${projectedPt.w.toFixed(1)},${Math.max(projectedPt.y - 24, 18).toFixed(1)}`}
                  fill="none"
                  stroke="rgba(143, 136, 255, 0.55)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              </svg>
            </>
          )}
        </div>

        {/* SVG-linked Callout Card */}
        <div className="editorial-card rounded-xl p-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2">
            <span className="font-mono-tabular text-xs font-semibold tracking-wider text-[#8f88ff]">
              {selectedNode.label}
            </span>
            <span className="font-mono-tabular text-[10px] uppercase text-[var(--text-muted)]">
              Active Node
            </span>
          </div>
          <div className="mt-3 space-y-2.5 text-xs">
            <div>
              <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-emerald-300">
                Observed
              </div>
              <p className="mt-0.5 font-mono-tabular text-[var(--text-primary)]">
                {selectedNode.observed}
              </p>
            </div>
            <div>
              <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#8f88ff]">
                Interpretation
              </div>
              <p className="mt-0.5 leading-relaxed text-[var(--text-secondary)]">
                {selectedNode.interpretation}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import React from 'react';
import {AbsoluteFill, Audio, Composition, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import gsap from 'gsap';

const PALETTES = [
  ['#071a2c', '#0b3b4f', '#d97706'],
  ['#0a2342', '#14507a', '#38bdf8'],
  ['#1c1033', '#4c1d95', '#f59e0b'],
  ['#052e22', '#065f46', '#fbbf24'],
  ['#2b0a1e', '#831843', '#fb923c'],
];

const Scene = ({scene, index, brand, kicker, cta, phone, isLast}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - scene.startFrame;
  const dur = Math.max(1, scene.endFrame - scene.startFrame);
  const ease = gsap.parseEase('power3.out');
  const enter = ease(Math.min(1, Math.max(0, local / (fps * 0.7))));
  const exit = interpolate(local, [dur - fps * 0.35, dur], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const [c1, c2, accent] = PALETTES[index % PALETTES.length];
  const drift = interpolate(local, [0, dur], [0, -40]);

  return (
    <AbsoluteFill style={{
      background: `linear-gradient(160deg, ${c1} 0%, ${c2} 58%, ${accent} 135%)`,
      color: 'white', fontFamily: 'Arial, sans-serif', opacity: exit,
    }}>
      <div style={{
        position: 'absolute', width: 900, height: 900, borderRadius: '50%',
        background: accent, opacity: 0.16, right: -320, top: -260 + drift,
      }} />
      <div style={{
        position: 'absolute', width: 560, height: 560, borderRadius: '50%',
        border: `3px solid ${accent}`, opacity: 0.35, left: -220, bottom: 260 - drift,
      }} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '0 90px 340px'}}>
        <div style={{
          fontSize: 40, letterSpacing: 10, textTransform: 'uppercase', opacity: 0.85 * enter,
          transform: `translateY(${(1 - enter) * 40}px)`,
        }}>{kicker}</div>
        <div style={{
          fontSize: 108, fontWeight: 800, lineHeight: 1.06, marginTop: 30,
          opacity: enter, transform: `translateY(${(1 - enter) * 70}px) scale(${0.96 + enter * 0.04})`,
        }}>{scene.headline}</div>
        <div style={{
          width: 180 * enter, height: 8, background: accent, borderRadius: 4, marginTop: 44,
        }} />
        <div style={{
          fontSize: 48, marginTop: 40, opacity: 0.92 * enter, lineHeight: 1.3,
          transform: `translateY(${(1 - enter) * 50}px)`,
        }}>{scene.sub}</div>
        {isLast && phone ? (
          <div style={{
            marginTop: 64, background: 'rgba(255,255,255,0.96)', color: '#0b3b4f',
            borderRadius: 999, padding: '30px 56px', fontSize: 46, fontWeight: 700,
            opacity: enter, transform: `scale(${0.9 + enter * 0.1})`,
          }}>{cta} · {phone}</div>
        ) : null}
      </AbsoluteFill>
      <div style={{
        position: 'absolute', top: 64, left: 0, right: 0, textAlign: 'center',
        fontSize: 36, letterSpacing: 6, textTransform: 'uppercase', opacity: 0.75,
      }}>{brand}</div>
    </AbsoluteFill>
  );
};

const Captions = ({words}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const idx = words.findIndex((w) => t >= w.start && t < w.end + 0.12);
  if (idx === -1) return null;
  const from = Math.max(0, idx - 2);
  const slice = words.slice(from, idx + 3);
  return (
    <div style={{
      position: 'absolute', left: 70, right: 70, bottom: 210, textAlign: 'center',
      fontFamily: 'Arial, sans-serif', fontSize: 62, fontWeight: 800, lineHeight: 1.25,
      textShadow: '0 4px 24px rgba(0,0,0,0.55)',
    }}>
      {slice.map((w, i) => {
        const active = from + i === idx;
        return (
          <span key={from + i} style={{
            color: active ? '#fbbf24' : 'white',
            background: active ? 'rgba(0,0,0,0.45)' : 'transparent',
            borderRadius: 14, padding: '2px 12px', margin: '0 2px',
            display: 'inline-block', transform: active ? 'scale(1.08)' : 'scale(1)',
          }}>{w.word}</span>
        );
      })}
    </div>
  );
};

const FactoryReel = (props) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const scenes = props.scenes || [];
  const active = scenes.findIndex((s) => frame >= s.startFrame && frame < s.endFrame);
  const index = active === -1 ? scenes.length - 1 : active;
  const scene = scenes[index];
  if (!scene) return <AbsoluteFill style={{background: '#071a2c'}} />;
  return (
    <AbsoluteFill>
      <Scene scene={scene} index={index} brand={props.brand} kicker={props.kicker}
        cta={props.cta} phone={props.phone} isLast={index === scenes.length - 1} />
      <Captions words={props.words || []} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 12, background: 'rgba(255,255,255,0.25)'}}>
        <div style={{height: '100%', width: `${(frame / durationInFrames) * 100}%`, background: '#fbbf24'}} />
      </div>
      {props.audioFile ? <Audio src={staticFile(props.audioFile)} /> : null}
    </AbsoluteFill>
  );
};

export const FactoryRoot = () => (
  <Composition
    id="FactoryReel"
    component={FactoryReel}
    durationInFrames={300}
    fps={30}
    width={1080}
    height={1920}
    defaultProps={{brand: 'Your Brand', kicker: 'Your Topic', cta: 'Follow for more', phone: '', scenes: [], words: [], audioFile: ''}}
    calculateMetadata={({props}) => ({
      durationInFrames: Math.max(30, props.totalFrames || 300),
    })}
  />
);

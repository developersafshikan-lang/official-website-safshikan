import React, { useEffect, useReducer, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Building2, Camera, Check, ChevronRight, Download, Gauge, Grid2X2, Info, Leaf, LifeBuoy, Package, Plus, Radio, RotateCcw, ScanLine, Settings2, Flashlight, Thermometer, Volume2, VolumeX, Waves, Zap } from 'lucide-react';
import { CONFIGURATOR_CATEGORIES, CONFIGURATOR_PROFILES, configurationReducer, getEquipment, initialConfiguration, makeConfigurationSummary } from './droneConfiguratorData';
import './DroneConfigurator.css';

const icons = { grid: Grid2X2, scan: ScanLine, leaf: Leaf, building: Building2, life: LifeBuoy, camera: Camera, thermal: Thermometer, light: Flashlight, speaker: Volume2, signal: Radio, beacon: Zap, spray: Waves, hose: Waves, box: Package, gauge: Gauge };
const mounts = [{ x: 43, y: 47 }, { x: 57, y: 48 }, { x: 31, y: 52 }, { x: 68, y: 53 }, { x: 44, y: 63 }, { x: 58, y: 63 }];
const origins = [{ x: 10, y: 18 }, { x: 90, y: 18 }, { x: 10, y: 50 }, { x: 90, y: 50 }, { x: 10, y: 82 }, { x: 90, y: 82 }];

function EquipmentIcon({ name, ...props }) {
  const Icon = icons[name] || Settings2;
  return <Icon size={20} strokeWidth={1.5} aria-hidden="true" {...props} />;
}

// Small synthesized interface cues: no audio files, and sound is opt-in.
function useInterfaceSound() {
  const context = useRef(null);
  const [enabled, setEnabled] = useState(false);
  useEffect(() => () => { context.current?.close().catch(() => {}); }, []);
  const play = async (kind = 'select', force = false) => {
    if (!enabled && !force) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!context.current || context.current.state === 'closed') context.current = new AudioContext();
      if (context.current.state === 'suspended') await context.current.resume();
      const ctx = context.current;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(kind === 'attach' ? 540 : 310, now);
      oscillator.frequency.exponentialRampToValueAtTime(kind === 'attach' ? 920 : 440, now + .09);
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(.035, now + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, now + .15);
      oscillator.connect(gain); gain.connect(ctx.destination);
      oscillator.start(now); oscillator.stop(now + .16);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    } catch { /* Audio unavailable: keep every visual control usable. */ }
  };
  return { enabled, play, toggle: () => { if (!enabled) play('select', true); setEnabled(value => !value); } };
}

function DroneStage({ profile, options, selected, onToggle, onInspect, focusedId, visible }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imageRef = useRef(null);
  useEffect(() => {
    if (imageRef.current?.complete && imageRef.current.naturalWidth) setLoaded(true);
  }, []);
  return <div className={`dc-stage ${loaded ? 'dc-stage-ready' : ''} ${visible ? 'dc-stage-visible' : ''}`}>
    <div className="dc-stage-grid" aria-hidden="true" />
    <div className="dc-orbit dc-orbit-outer" aria-hidden="true" /><div className="dc-orbit dc-orbit-inner" aria-hidden="true" />
    <div className="dc-stage-cross dc-stage-cross-a" aria-hidden="true">+</div><div className="dc-stage-cross dc-stage-cross-b" aria-hidden="true">+</div>
    <div className="dc-drone-entry">
      <img ref={imageRef} src={profile.image} alt={`${profile.shortName} — existing platform artwork`} loading="lazy" decoding="async" onLoad={() => setLoaded(true)} onError={() => { setFailed(true); setLoaded(true); }} className={failed ? 'dc-image-failed' : ''} />
      {failed && <p className="dc-image-message">Platform image unavailable.<br />You can still select equipment.</p>}
    </div>
    {loaded && !failed && <div className="dc-scan-pass" aria-hidden="true" />}
    <svg className="dc-connectors" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {options.map((item, i) => <path key={item.id} className={selected.includes(item.id) ? 'dc-line-selected' : ''} d={`M ${origins[i].x} ${origins[i].y} H ${i % 2 ? 78 : 22} L ${mounts[i].x} ${mounts[i].y}`} />)}
    </svg>
    {options.map((item, i) => {
      const equipped = selected.includes(item.id);
      const point = mounts[i];
      return <React.Fragment key={item.id}>
        <button type="button" className={`dc-slot dc-slot-${i} ${equipped ? 'dc-slot-selected' : ''} ${focusedId === item.id ? 'dc-slot-focused' : ''}`} aria-pressed={equipped} aria-label={`${equipped ? 'Remove' : 'Add'} ${item.label}`} onClick={() => onToggle(item)} onFocus={() => onInspect(item.id)} onMouseEnter={() => onInspect(item.id)}>
          <span className="dc-slot-icon"><EquipmentIcon name={item.icon} /><span className="dc-slot-indicator">{equipped ? <Check size={10} /> : <Plus size={10} />}</span></span>
          <span className="dc-slot-label">{item.label}</span>
        </button>
        {equipped && <span className={`dc-mounted dc-mounted-${item.icon}`} style={{ left: `${point.x}%`, top: `${point.y}%`, '--dc-from-x': `${(origins[i].x - point.x) * 5}px`, '--dc-from-y': `${(origins[i].y - point.y) * 4}px` }} aria-hidden="true"><EquipmentIcon name={item.icon} size={16} /></span>}
      </React.Fragment>;
    })}
    <span className="dc-stage-caption"><span />{selected.length ? `${selected.length} equipment options selected` : 'Base platform · select a module'}</span>
  </div>;
}

export default function DroneConfigurator({ products }) {
  const [state, dispatch] = useReducer(configurationReducer, initialConfiguration);
  const [focusedId, setFocusedId] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const [visible, setVisible] = useState(false);
  const sectionRef = useRef(null);
  const downloadTimers = useRef(new Map());
  const sound = useInterfaceSound();
  const profile = CONFIGURATOR_PROFILES.find(p => p.id === state.droneId);
  const product = products.find(p => p.id === profile.id);
  const profiles = CONFIGURATOR_PROFILES.filter(p => products.some(product => product.id === p.id) && (state.category === 'all' || p.category === state.category));
  const options = getEquipment(profile);
  const selected = state.selections[profile.id] || [];
  const focused = options.find(item => item.id === focusedId);
  const chosen = options.filter(item => selected.includes(item.id));
  const summary = product ? makeConfigurationSummary(profile, product, selected) : '';

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: .05 });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const timers = downloadTimers.current;
    return () => timers.forEach((timer, url) => { window.clearTimeout(timer); URL.revokeObjectURL(url); });
  }, []);

  const selectPlatform = (id) => {
    if (id === state.droneId) return;
    dispatch({ type: 'drone', id }); setFocusedId(null); sound.play();
    setAnnouncement(`${CONFIGURATOR_PROFILES.find(p => p.id === id).shortName} selected. Your saved equipment choices for this platform are restored.`);
  };
  const selectCategory = (id) => {
    dispatch({ type: 'category', id }); setFocusedId(null); sound.play();
    setAnnouncement(`${CONFIGURATOR_CATEGORIES.find(category => category.id === id).name} platforms shown.`);
  };
  const toggleEquipment = (item) => {
    const removing = selected.includes(item.id);
    dispatch({ type: 'toggle', id: item.id }); setFocusedId(item.id); sound.play(removing ? 'select' : 'attach');
    setAnnouncement(`${item.label} ${removing ? 'removed from' : 'added to'} your configuration. ${selected.length + (removing ? -1 : 1)} of 6 options selected.`);
  };
  const reset = () => {
    dispatch({ type: 'reset' }); setFocusedId(null); sound.play();
    setAnnouncement(`${profile.shortName} reset to the base platform.`);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([summary], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = `safshikan-${profile.id}-configuration.txt`;
    document.body.appendChild(link); link.click(); link.remove();
    const timer = window.setTimeout(() => { URL.revokeObjectURL(url); downloadTimers.current.delete(url); }, 1000);
    downloadTimers.current.set(url, timer);
    setAnnouncement('Your configuration summary is ready to download.');
  };

  if (!product) return null;
  return <section id="drone-studio" className="dc-section" aria-labelledby="dc-title" ref={sectionRef}>
    <div className="home-container">
      <div className="dc-section-top"><p className="dc-eyebrow"><span />SAFSHIKAN CONFIGURATION STUDIO</p><span className="dc-section-number">DESIGNED AROUND YOU <ArrowDownRight size={18} aria-hidden="true" /></span></div>
      <div className="dc-heading"><h2 id="dc-title">YOUR PLATFORM.<br /><span>YOUR POSSIBILITIES.</span></h2><div><p>Choose your drone. Explore the equipment.<br />Build a setup around your work.</p><span className="dc-live-label"><span />INTERACTIVE EQUIPMENT PREVIEW</span></div></div>

      <div className="dc-console">
        <div className="dc-console-top"><span><Settings2 size={17} aria-hidden="true" /> CONFIGURE YOUR DRONE</span><span className="dc-steps"><b>01</b> SELECT <ChevronRight size={12} /><b>02</b> EQUIP <ChevronRight size={12} /><b>03</b> REVIEW</span></div>
        <div className="dc-categories" role="group" aria-label="Choose an application category">
          {CONFIGURATOR_CATEGORIES.map(category => <button key={category.id} type="button" aria-pressed={state.category === category.id} onClick={() => selectCategory(category.id)}><EquipmentIcon name={category.icon} size={18} /><span>{category.name}</span><small>{CONFIGURATOR_PROFILES.filter(p => products.some(product => product.id === p.id) && (category.id === 'all' || p.category === category.id)).length.toString().padStart(2, '0')}</small></button>)}
        </div>

        <div className="dc-workbench">
          <aside className="dc-platforms" aria-label="Choose a drone">
            <div className="dc-panel-label">01 / PLATFORM <span>{profiles.length.toString().padStart(2, '0')}</span></div>
            <div className="dc-platform-list">
              {profiles.map((item, i) => <button key={item.id} className={`dc-platform ${state.droneId === item.id ? 'dc-platform-selected' : ''}`} type="button" aria-pressed={state.droneId === item.id} onClick={() => selectPlatform(item.id)}>
                <span className="dc-platform-index">{String(i + 1).padStart(2, '0')}</span><img src={item.image} alt="" loading="lazy" width="90" height="60" />
                <span className="dc-platform-name">{item.shortName}<small>{state.selections[item.id]?.length ? `${state.selections[item.id].length} options selected` : item.role}</small></span>
                {state.droneId === item.id && <span className="dc-platform-tick"><Check size={11} aria-hidden="true" /></span>}
              </button>)}
            </div>
            <p className="dc-platform-note">Your choices stay with each platform while you explore.</p>
          </aside>

          <div className="dc-viewer">
            <div className="dc-viewer-heading"><div><p>{profile.code} <span>/ {profile.role}</span></p><h3>{profile.shortName}</h3></div><span className="dc-view-badge">EQUIPMENT VIEW</span></div>
            <DroneStage key={profile.id} profile={profile} options={options} selected={selected} focusedId={focusedId} onToggle={toggleEquipment} onInspect={setFocusedId} visible={visible} />
            <div className="dc-module-detail" aria-live="polite"><span className="dc-detail-icon"><EquipmentIcon name={focused?.icon || 'grid'} size={22} /></span><div><strong>{focused ? focused.label : 'Make it yours.'}{focused && selected.includes(focused.id) && <span>SELECTED</span>}</strong><p>{focused ? focused.detail : 'Select the equipment slots around your drone to preview a configuration.'}</p></div></div>
            <p className="dc-artwork-note">Existing platform artwork · accessory positions illustrated</p>
          </div>

          <aside className="dc-specs" aria-label="Configuration details">
            <div className="dc-panel-label">02 / YOUR SETUP <Settings2 size={15} aria-hidden="true" /></div>
            <div className="dc-count"><strong key={selected.length}>{String(selected.length).padStart(2, '0')}<span>/ 06</span></strong><p>Equipment options selected</p><div className="dc-count-rail" aria-hidden="true">{options.map((item, i) => <span key={item.id} className={i < selected.length ? 'dc-rail-active' : ''} />)}</div></div>
            <div className="dc-capabilities"><h4>CONFIGURATION CHANGES</h4>{chosen.length ? <ul>{chosen.map(item => <li key={item.id}><Check size={14} aria-hidden="true" /><span>{item.feature}<small>Requested</small></span></li>)}</ul> : <p className="dc-base-message">Base platform selected.<br />Add equipment to see your setup take shape.</p>}</div>
            <details className="dc-base-specs" open><summary>BASE SPECIFICATIONS <Plus size={14} aria-hidden="true" /></summary><dl>{profile.specs.map(([label, key]) => <div key={key}><dt>{label}</dt><dd>{product.specs[key] || 'To be confirmed'}</dd></div>)}</dl></details>
            <p className="dc-spec-note"><Info size={15} aria-hidden="true" /><span>Catalogue values. Equipment changes require a fitment and performance review.</span></p>
          </aside>
        </div>

        <div className="dc-console-bottom">
          <div className="dc-secondary-actions"><button type="button" onClick={reset} disabled={!selected.length}><RotateCcw size={16} aria-hidden="true" />Reset setup</button><button type="button" onClick={sound.toggle} aria-pressed={sound.enabled}>{sound.enabled ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}Sound {sound.enabled ? 'on' : 'off'}</button></div>
          <div className="dc-primary-actions"><button type="button" onClick={download}><Download size={16} aria-hidden="true" />Save setup</button><a href={`mailto:info@safshikan.com?subject=${encodeURIComponent(`Configuration enquiry — ${product.name}`)}&body=${encodeURIComponent(summary)}`} className="dc-enquire">Enquire about this setup <ArrowUpRight size={18} aria-hidden="true" /></a></div>
        </div>
      </div>
      <div className="dc-footnote"><p><Info size={15} aria-hidden="true" />An equipment preview for civilian applications. Final fitment, availability and performance are confirmed on enquiry.</p><a href="#platforms">Explore the full fleet <ArrowDownRight size={16} aria-hidden="true" /></a></div>
      <p className="dc-sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
    </div>
  </section>;
}

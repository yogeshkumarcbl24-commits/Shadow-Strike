import type { Game } from '../game/engine';
import { settings } from '../game/config';
export function Hud({ ui }: { ui: any }) {
  if (ui.cine) return null; const k = Math.round(ui.wind * 10) / 10;
  return <div className={'hud' + (ui.scoped ? ' scoped' : '')}>
    <div className="tl"><p className="goal">{ui.goal}</p>{ui.alarm && <p className="alarm">Alarm raised</p>}</div>
    <div className="notes">{(ui.notes || []).map((n: any) => <p key={n.text + n.kind} className={n.kind}>{n.text}</p>)}</div>
    {ui.said && <div className="said"><b>{ui.said.who}</b><p>{ui.said.text}</p></div>}
    {ui.readout && <div className="env"><div className="wind"><svg viewBox="-20 -20 40 40" style={{ transform: `rotate(${-ui.windA * 57.3}deg)` }} aria-hidden="true"><path d="M0 -15L8 9L0 4L-8 9Z" /></svg><span>Wind {k} m/s</span></div>{ui.scoped && <div>Range {ui.range ? Math.round(ui.range) + ' m' : 'none'}</div>}</div>}
    <div className="br">{ui.scoped && <span className="dim">{ui.zoom}x, zero {ui.zero} m</span>}<div className="ammo"><b>{ui.ammo}</b><span>/ {ui.reserve}</span></div><div className="rounds">{Array.from({ length: ui.mag || 0 }, (_, i) => <i key={i} className={i < ui.ammo ? 'on' : ''} />)}</div><span className="dim">{ui.reloading ? 'Reloading' : ui.rifle}</span>{ui.hp < 100 && <div className="hp"><i style={{ width: ui.hp + '%' }} /></div>}</div>
    <span className="fps">{ui.fps} FPS</span></div>;
}
export function TouchControls({ game }: { game: Game }) { const T = (l: string, f: () => void, c = '') => <button className={c} onPointerDown={e => { e.preventDefault(); e.stopPropagation(); f(); }}>{l}</button>; return <div className="touch"><div>{T('Scope', () => game.scope())}{T('Zoom', () => game.press('KeyZ'))}<button onPointerDown={() => game.hold('ShiftLeft', true)} onPointerUp={() => game.hold('ShiftLeft', false)} onPointerCancel={() => game.hold('ShiftLeft', false)}>Breath</button></div><div>{T('Pause', () => game.pause(true))}{T('Reload', () => game.press('KeyR'))}{T('Fire', () => game.trigger(), 'fire')}</div></div>; }
void settings;

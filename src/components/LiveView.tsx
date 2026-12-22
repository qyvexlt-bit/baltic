'use client';
import { useEffect, useRef, useState } from 'react';

const call = (body: object) =>
  fetch('/api/stream', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true })
    .then((r) => { if (!r.ok) throw new Error(); return r.json(); });

function Player({ license }: { license: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [msg, setMsg] = useState('Jungiamasi…');
  useEffect(() => {
    let id = 0, off = false, answered = false, added = 0;
    let pc: RTCPeerConnection | null = null;
    let timer: ReturnType<typeof setTimeout>;
    async function tick() {
      try {
        const s = await call({ action: 'poll', id });
        if (off) return;
        if (s.status === 'error' || s.status === 'closed') return setMsg(s.message || 'Transliacija baigta.');
        if (s.offer && !pc) {
          pc = new RTCPeerConnection({ iceServers: JSON.parse(s.ice || '[]') });
          pc.ontrack = (e) => { if (video.current) video.current.srcObject = e.streams[0] ?? new MediaStream([e.track]); };
          pc.onconnectionstatechange = () => setMsg(pc?.connectionState === 'connected' ? 'Tiesiogiai' : pc?.connectionState === 'failed' ? 'Ryšys nepavyko. Gali reikėti TURN serverio.' : 'Jungiamasi…');
          await pc.setRemoteDescription({ type: 'offer', sdp: s.offer });
          await pc.setLocalDescription(await pc.createAnswer());
        }
        if (pc) {
          const c = JSON.parse(s.cands || '[]');
          for (; added < c.length; added++) await pc.addIceCandidate(c[added]).catch(() => {});
          if (!answered && pc.iceGatheringState === 'complete') {
            await call({ action: 'answer', id, sdp: pc.localDescription!.sdp });
            answered = true;
          }
        }
      } catch {
        setMsg('Nepavyko susisiekti, bandoma dar kartą…');
      }
      if (!off) timer = setTimeout(tick, 1500);
    }
    call({ action: 'start', license }).then((r) => { id = r.id; if (off) call({ action: 'stop', id }); else tick(); })
      .catch(() => setMsg('Nepavyko pradėti. Patikrink, ar paleistas resursas.'));
    return () => { off = true; clearTimeout(timer); pc?.close(); if (id) call({ action: 'stop', id }).catch(() => {}); };
  }, [license]);
  return (
    <div className="live">
      <video ref={video} autoPlay muted playsInline controls />
      <small>{msg}</small>
    </div>
  );
}

export function LiveView({ license }: { license: string }) {
  const [on, setOn] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => setOn(!on)}>{on ? 'Baigti stebėjimą' : 'Stebėti ekraną'}</button>
      {on && <Player license={license} />}
    </>
  );
}

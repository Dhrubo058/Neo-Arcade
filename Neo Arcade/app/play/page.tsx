"use client";

import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense, useEffect, useState, useRef } from 'react';
import EmulatorPlayer from '@/src/components/EmulatorPlayer';
import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import socket from '@/src/lib/socket';

// Standard gamepad button indices (Gamepad API 'standard' mapping)
const INPUT_TO_BUTTON: Record<string, number> = {
  'ArrowUp':    12,
  'ArrowDown':  13,
  'ArrowLeft':  14,
  'ArrowRight': 15,
  'KeyZ':  0,  // A (NeoGeo A)
  'KeyX':  1,  // B (NeoGeo B)
  'KeyC':  2,  // X (NeoGeo C)
  'KeyV':  3,  // Y (NeoGeo D)
  'Shift': 8,  // Select
  'Enter': 9,  // Start
};

function PlayContent() {
  const searchParams = useSearchParams();
  const rom    = searchParams.get('rom');
  const roomId = searchParams.get('room');
  const router = useRouter();

  const [gamepadsConnected, setGamepadsConnected] = useState<boolean[]>([false, false, false, false]);
  // One RTCPeerConnection per connecting player, keyed by their socket id.
  // This is purely an addition alongside player-input (Socket.IO) — a data
  // channel message and a Socket.IO player-input message both end up calling
  // the same forwardInput, so gameplay is identical either way; only the
  // transport differs.
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());

  const gameName = rom
    ? rom.split('/').pop()!.replace('.zip','')
        .split(/[-_]/).map((w:string) => w.charAt(0).toUpperCase()+w.slice(1)).join(' ')
    : 'Unknown Game';

  // Send a virtual gamepad button event to the emulator iframe, addressed to
  // the correct slot. playerIndex comes from the server (stable, join-order
  // based) — the emulator already has all 4 slots pre-connected, so this is
  // pure state mutation on the emulator side, no creation/race involved.
  const forwardInput = (playerIndex: number, input: string, state: string) => {
    const buttonIndex = INPUT_TO_BUTTON[input];
    if (buttonIndex === undefined) return;
    const iframe = document.getElementById('emulator-frame') as HTMLIFrameElement;
    if (!iframe?.contentWindow) return;
    iframe.contentWindow.postMessage(
      { type: 'VIRTUAL_GAMEPAD_UPDATE', playerIndex, buttonIndex, state }, '*'
    );
  };

  useEffect(() => {
    if (!roomId) return;

    if (!socket.connected) socket.connect();
    const claimHost = () => socket.emit('rejoin-as-host', { roomId });
    if (socket.connected) claimHost();
    else socket.once('connect', claimHost);

    socket.on('player-input', ({ playerIndex, input, state }:
        { playerIndex: number; input: string; state: string }) => {
      forwardInput(playerIndex, input, state);
    });

    socket.on('player-joined', (players: any[]) => {
      const c: boolean[] = [false, false, false, false];
      players.forEach((_: unknown, i: number) => { if (i < 4) c[i] = true; });
      setGamepadsConnected(c);
    });

    // A controller is attempting a direct data-channel link. This runs once
    // per connecting player, right as they join — never re-triggered mid-game.
    socket.on('rtc-offer', ({ playerIndex, from, offer }:
        { playerIndex: number; from: string; offer: RTCSessionDescriptionInit }) => {
      peersRef.current.get(from)?.close();
      const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      peersRef.current.set(from, pc);

      pc.ondatachannel = (e) => {
        const dc = e.channel;
        dc.onmessage = (msg) => {
          try {
            const { input, state } = JSON.parse(msg.data);
            forwardInput(playerIndex, input, state);
          } catch {}
        };
      };

      pc.onicecandidate = (e) => {
        if (e.candidate) socket.emit('rtc-ice', { roomId, to: from, candidate: e.candidate });
      };

      pc.setRemoteDescription(offer)
        .then(() => pc.createAnswer())
        .then(answer => { pc.setLocalDescription(answer); socket.emit('rtc-answer', { roomId, to: from, answer }); })
        .catch(() => { pc.close(); peersRef.current.delete(from); });
    });

    socket.on('rtc-ice', ({ candidate, from }: { candidate: RTCIceCandidateInit; from?: string }) => {
      if (!from) return;
      peersRef.current.get(from)?.addIceCandidate(candidate).catch(() => {});
    });

    socket.on('player-left', (updatedPlayers: any[]) => {
      const stillHere = new Set(updatedPlayers.map((p: any) => p.id));
      for (const [id, pc] of peersRef.current.entries()) {
        if (!stillHere.has(id)) { pc.close(); peersRef.current.delete(id); }
      }
    });

    socket.on('room-closed', () => router.push('/'));

    return () => {
      socket.off('player-input');
      socket.off('player-joined');
      socket.off('rtc-offer');
      socket.off('rtc-ice');
      socket.off('player-left');
      socket.off('room-closed');
      peersRef.current.forEach(pc => pc.close());
      peersRef.current.clear();
    };
  }, [roomId, router]);

  if (!rom) {
    return (
      <div style={{ minHeight:'100vh', background:'#101622', display:'flex',
        flexDirection:'column', alignItems:'center', justifyContent:'center',
        textAlign:'center', color:'#f1f5f9', fontFamily:"'Space Grotesk',sans-serif" }}>
        <div style={{ fontSize:48, marginBottom:16 }}>🎮</div>
        <h1 style={{ fontSize:'2.5rem', fontWeight:700, marginBottom:12 }}>No ROM Selected</h1>
        <Link href="/" style={{ background:'#0d59f2', color:'#fff', fontWeight:600,
          padding:'0.75rem 2rem', borderRadius:14, textDecoration:'none' }}>← Back</Link>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-black overflow-hidden">
      <div className="bg-zinc-900 border-b border-zinc-800 px-4 py-2 flex items-center justify-between flex-shrink-0">
        <Link href="/" className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-[10px] md:text-sm font-bold uppercase tracking-widest">
          <ChevronLeft className="w-4 h-4" />Back
        </Link>
        <div className="flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-white font-black italic text-[10px] md:text-sm uppercase truncate max-w-[180px] md:max-w-none">
            Playing: {gameName}
          </span>
          {roomId && (
            <div className="hidden sm:flex items-center gap-2 border-l border-zinc-800 pl-3">
              {gamepadsConnected.map((c, i) => (
                <div key={i} className="flex items-center gap-1">
                  <div className={`w-1.5 h-1.5 rounded-full ${c?'bg-emerald-500':'bg-zinc-800'}`} />
                  <span className={`text-[8px] font-black uppercase tracking-widest ${c?'text-emerald-500':'text-zinc-700'}`}>P{i+1}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="w-12 md:w-20" />
      </div>
      <div className="flex-1 relative">
        <div className="relative w-full h-full bg-black">
          <iframe
            id="emulator-frame"
            src={`/emulator/index.html?rom=${encodeURIComponent(rom)}`}
            className="w-full h-full border-none"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}

export default function Play() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-black flex items-center justify-center text-white font-bold uppercase tracking-widest">Loading...</div>
    }>
      <PlayContent />
    </Suspense>
  );
}

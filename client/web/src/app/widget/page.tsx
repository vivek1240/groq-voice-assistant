"use client";

import {
  AgentState,
  LiveKitRoom,
  RoomAudioRenderer,
  VoiceAssistantControlBar,
  useVoiceAssistant,
  useConnectionState,
} from "@livekit/components-react";
import { AnimatePresence, motion } from "framer-motion";
import { MediaDeviceFailure, ConnectionState } from "livekit-client";
import { useCallback, useEffect, useState } from "react";
import type { ConnectionDetails } from "../api/connection-details/route";

// Simplified widget version of the voice assistant
export default function WidgetPage() {
  const [connectionDetails, updateConnectionDetails] = useState<ConnectionDetails | undefined>(undefined);
  const [agentState, setAgentState] = useState<AgentState>("disconnected");
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Notify parent window of state changes
  const notifyParent = useCallback((event: string, data?: any) => {
    if (window.parent !== window) {
      window.parent.postMessage({ type: "pax-voice-widget", event, data }, "*");
    }
  }, []);

  useEffect(() => {
    notifyParent("ready");
  }, [notifyParent]);

  useEffect(() => {
    notifyParent("stateChange", { agentState });
  }, [agentState, notifyParent]);

  const onConnectButtonClicked = useCallback(async () => {
    if (agentState === "connecting" || connectionDetails !== undefined) {
      return;
    }

    try {
      setConnectionError(null);
      setAgentState("connecting");
      notifyParent("connecting");

      const url = new URL("/api/connection-details", window.location.origin);
      const response = await fetch(url.toString());
      
      if (!response.ok) {
        throw new Error(`Failed to connect: ${response.status}`);
      }
      
      const data = await response.json();
      updateConnectionDetails(data);
      notifyParent("connected", { roomName: data.roomName });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Connection failed";
      setConnectionError(errorMessage);
      updateConnectionDetails(undefined);
      setAgentState("disconnected");
      notifyParent("error", { message: errorMessage });
    }
  }, [agentState, connectionDetails, notifyParent]);

  const handleDisconnect = useCallback(() => {
    updateConnectionDetails(undefined);
    setAgentState("disconnected");
    setConnectionError(null);
    notifyParent("disconnected");
  }, [notifyParent]);

  return (
    <main className="h-screen w-screen text-white flex items-center justify-center p-6 overflow-hidden" style={{ background: 'linear-gradient(145deg, #0a0a0f 0%, #12121a 50%, #0a0a0f 100%)' }}>
      {/* Background effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-sm relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}>
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
              </svg>
            </div>
            <h1 className="text-xl font-bold" style={{ background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Pax Voice AI
            </h1>
          </div>
          <p className="text-slate-500 text-sm">Your AI Health Coach</p>
        </div>

        {/* Voice Interface */}
        <LiveKitRoom
          token={connectionDetails?.participantToken}
          serverUrl={connectionDetails?.serverUrl}
          connect={connectionDetails !== undefined}
          audio={true}
          video={false}
          onMediaDeviceFailure={(failure) => {
            if (failure === MediaDeviceFailure.PermissionDenied) {
              setConnectionError("Microphone access denied");
              notifyParent("error", { message: "Microphone access denied" });
            }
          }}
          onDisconnected={handleDisconnect}
          className="flex flex-col items-center"
        >
          <WidgetVoiceUI
            agentState={agentState}
            onStateChange={setAgentState}
            onConnect={onConnectButtonClicked}
            connectionError={connectionError}
          />
          <RoomAudioRenderer />
        </LiveKitRoom>
      </div>
    </main>
  );
}

function WidgetVoiceUI({
  agentState,
  onStateChange,
  onConnect,
  connectionError,
}: {
  agentState: AgentState;
  onStateChange: (state: AgentState) => void;
  onConnect: () => void;
  connectionError: string | null;
}) {
  const { state } = useVoiceAssistant();
  const connectionState = useConnectionState();

  useEffect(() => {
    if (connectionState === ConnectionState.Connected) {
      onStateChange(state);
    }
  }, [state, connectionState, onStateChange]);

  const isConnected = connectionState === ConnectionState.Connected;
  const isConnecting = agentState === "connecting";

  // Visualization bars for connected state
  const barCount = 7;
  const bars = Array.from({ length: barCount });

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      {/* Animated Orb/Bars */}
      <div className="relative w-36 h-36 flex items-center justify-center">
        {isConnected ? (
          // Connected - Audio visualization bars
          <div className="flex items-end justify-center gap-1.5 h-24">
            {bars.map((_, i) => (
              <motion.div
                key={i}
                className="w-2 rounded-full"
                style={{ background: 'linear-gradient(to top, #6366f1, #a855f7)' }}
                animate={{
                  height: state === "speaking" 
                    ? [16, 48 + Math.random() * 32, 16]
                    : state === "listening"
                    ? [12, 28 + Math.random() * 20, 12]
                    : [8, 12, 8],
                }}
                transition={{
                  duration: 0.35 + Math.random() * 0.15,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.08,
                }}
              />
            ))}
          </div>
        ) : (
          // Idle/Connecting state - Gradient Orb
          <motion.div
            className="relative cursor-pointer"
            onClick={!isConnecting ? onConnect : undefined}
            whileHover={!isConnecting ? { scale: 1.05 } : {}}
            whileTap={!isConnecting ? { scale: 0.95 } : {}}
          >
            <motion.div
              className="w-28 h-28 rounded-full flex items-center justify-center relative"
              style={{
                background: isConnecting 
                  ? 'linear-gradient(135deg, #f59e0b 0%, #f97316 100%)'
                  : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)',
                boxShadow: isConnecting
                  ? '0 0 40px rgba(245, 158, 11, 0.4), 0 0 80px rgba(249, 115, 22, 0.2)'
                  : '0 0 40px rgba(99, 102, 241, 0.4), 0 0 80px rgba(139, 92, 246, 0.2)',
              }}
              animate={isConnecting ? { 
                scale: [1, 1.05, 1],
                boxShadow: [
                  '0 0 40px rgba(245, 158, 11, 0.4), 0 0 80px rgba(249, 115, 22, 0.2)',
                  '0 0 60px rgba(245, 158, 11, 0.6), 0 0 100px rgba(249, 115, 22, 0.3)',
                  '0 0 40px rgba(245, 158, 11, 0.4), 0 0 80px rgba(249, 115, 22, 0.2)',
                ]
              } : {}}
              transition={isConnecting ? { duration: 1.5, repeat: Infinity, ease: "easeInOut" } : {}}
            >
              {/* Inner glow */}
              <div className="absolute inset-0 rounded-full opacity-50" style={{
                background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.4) 0%, transparent 60%)',
              }} />
              
              {isConnecting ? (
                <motion.div
                  className="w-8 h-8 border-3 border-white border-t-transparent rounded-full"
                  style={{ borderWidth: '3px' }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
              ) : (
                <svg className="w-10 h-10 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                  <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
                </svg>
              )}
            </motion.div>
          </motion.div>
        )}
      </div>

      {/* Status Badge */}
      <div className="text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={isConnected ? state : agentState}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
              connectionError 
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : isConnected
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : isConnecting
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                : 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${
              connectionError 
                ? 'bg-red-400'
                : isConnected
                ? 'bg-emerald-400 animate-pulse'
                : isConnecting
                ? 'bg-amber-400 animate-pulse'
                : 'bg-slate-400'
            }`} />
            {connectionError
              ? connectionError
              : isConnected
              ? state === "listening"
                ? "Listening..."
                : state === "thinking"
                ? "Thinking..."
                : state === "speaking"
                ? "Speaking..."
                : "Connected"
              : isConnecting
              ? "Connecting..."
              : "Tap to start"}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Hint text for idle state */}
      {!isConnected && !isConnecting && !connectionError && (
        <p className="text-slate-600 text-xs">Click the orb to begin</p>
      )}

      {/* Disconnect Button */}
      {isConnected && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2"
        >
          <VoiceAssistantControlBar />
        </motion.div>
      )}
    </div>
  );
}

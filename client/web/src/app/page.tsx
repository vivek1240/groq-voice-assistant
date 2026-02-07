"use client";

import { CloseIcon } from "@/components/CloseIcon";
import {
  AgentState,
  DisconnectButton,
  LiveKitRoom,
  RoomAudioRenderer,
  VoiceAssistantControlBar,
  useMultibandTrackVolume,
  useVoiceAssistant,
  useConnectionState,
  useRoomContext,
} from "@livekit/components-react";
import { useKrispNoiseFilter } from "@livekit/components-react/krisp";
import { AnimatePresence, motion } from "framer-motion";
import { MediaDeviceFailure, RoomEvent, ConnectionState } from "livekit-client";
import { useCallback, useEffect, useState, useRef } from "react";
import type { ConnectionDetails } from "./api/connection-details/route";

// Icons as components
const MicIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
  </svg>
);

const DollarIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ClockIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ChatIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
  </svg>
);

const ChartIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);

const ShieldIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
  </svg>
);

const ZapIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
  </svg>
);

const CheckIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
  </svg>
);

const XIcon = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const InfoIcon = () => (
  <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const UserIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const BotIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

export default function Page() {
  const [connectionDetails, updateConnectionDetails] = useState<
    ConnectionDetails | undefined
  >(undefined);
  const [agentState, setAgentState] = useState<AgentState>("disconnected");
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState(0);
  const [currentCallId, setCurrentCallId] = useState<string | null>(null);

  const onConnectButtonClicked = useCallback(async () => {
    if (agentState === "connecting" || connectionDetails !== undefined) {
      console.log("Already connecting or connected, ignoring click");
      return;
    }

    try {
      setConnectionError(null);
      setAgentState("connecting");
      console.log("Initiating new connection...");

      const url = new URL(
        process.env.NEXT_PUBLIC_CONN_DETAILS_ENDPOINT ??
          "/api/connection-details",
        window.location.origin
      );
      console.log("Fetching connection details from:", url.toString());
      const response = await fetch(url.toString());
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to get connection details: ${response.status} ${errorText}`);
      }
      
      const connectionDetailsData = await response.json();
      console.log("Connection details received:", {
        serverUrl: connectionDetailsData.serverUrl,
        roomName: connectionDetailsData.roomName,
        participantName: connectionDetailsData.participantName,
      });
      updateConnectionDetails(connectionDetailsData);
      setCurrentCallId(null); // Clear previous call ID when starting new call
    } catch (error) {
      console.error("Error getting connection details:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      setConnectionError(errorMessage);
      updateConnectionDetails(undefined);
      setAgentState("disconnected");
      alert(`Failed to connect: ${errorMessage}\n\nMake sure:\n1. The agent is running (python main.py dev)\n2. Environment variables are set correctly\n3. LiveKit server is accessible`);
    }
  }, [agentState, connectionDetails]);

  const handleDisconnect = useCallback(() => {
    console.log("=== DISCONNECT HANDLER CALLED ===");
    // Don't clear currentCallId here - it should persist after disconnect
    // so we can show the call results
    updateConnectionDetails(undefined);
    setAgentState("disconnected");
    setConnectionError(null);
    setSessionId(prev => prev + 1);
  }, []);

  const isConnected = connectionDetails !== undefined;

  return (
    <main className="h-screen w-screen overflow-hidden text-white" style={{ background: 'var(--bg-primary)' }}>
      {/* Background gradient effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
      </div>

      <div className="h-full flex flex-col relative z-10">
        {/* Header */}
        <header className="glass border-b border-white/10 px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-gradient)' }}>
                <MicIcon />
              </div>
              <div>
                <h1 className="text-xl font-bold gradient-text">Pax Voice AI</h1>
                <p className="text-xs text-slate-500">Evaluation Dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-full glass ${
                isConnected 
                  ? 'border border-emerald-500/30' 
                  : 'border border-slate-500/30'
              }`}>
                <div className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'
                }`} />
                <span className="text-xs font-medium text-slate-300">
                  {isConnected ? 'Live Session' : 'Ready'}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content - Two Panel Layout */}
        <div className="flex-1 flex overflow-hidden">
          {/* LEFT PANEL - Call Interface */}
          <div className="w-[420px] min-w-[420px] border-r border-white/10 flex flex-col overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
            <div className="px-6 py-4 border-b border-white/5">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center bg-indigo-500/20">
                  <MicIcon />
                </div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Voice Interface</h2>
              </div>
            </div>
            
            <div className="flex-1 flex flex-col items-center justify-center p-6 overflow-hidden">
              {isConnected ? (
                <LiveKitRoom
                  key={`session-${sessionId}-${connectionDetails.roomName}`}
                  className="h-full w-full flex flex-col"
                  data-lk-theme="default"
                  token={connectionDetails.participantToken}
                  serverUrl={connectionDetails.serverUrl}
                  connect={true}
                  audio={true}
                  video={false}
                  onMediaDeviceFailure={onDeviceFailure}
                  onDisconnected={() => {
                    console.log("LiveKitRoom onDisconnected callback fired");
                    handleDisconnect();
                  }}
                  onError={(error) => {
                    const errorMsg = error.message || "Unknown error";
                    if (errorMsg.includes("Client initiated disconnect")) {
                      console.log("Ignoring expected disconnect error");
                      return;
                    }
                    console.error("LiveKit connection error:", error);
                    setConnectionError(`Connection error: ${errorMsg}`);
                    handleDisconnect();
                  }}
                >
                  <ConnectedContent 
                    onStateChange={setAgentState} 
                    onDisconnect={handleDisconnect}
                    roomName={connectionDetails.roomName}
                    onCallEnded={setCurrentCallId}
                  />
                </LiveKitRoom>
              ) : (
                <DisconnectedContent
                  agentState={agentState}
                  connectionError={connectionError}
                  onConnectButtonClicked={onConnectButtonClicked}
                />
              )}
            </div>
          </div>

          {/* RIGHT PANEL - Evaluation Results */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-white/5" style={{ background: 'rgba(18, 18, 26, 0.5)' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg flex items-center justify-center bg-purple-500/20">
                    <ChartIcon />
                  </div>
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Call Analytics & Evaluation</h2>
                </div>
                {currentCallId && (
                  <span className="text-xs text-slate-500 font-mono">{currentCallId.replace('call_', '').slice(0, 30)}...</span>
                )}
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6" style={{ background: 'var(--bg-primary)' }}>
              <EvaluationResultsPanel callId={currentCallId} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

// Content shown when connected to LiveKit room
function ConnectedContent(props: { 
  onStateChange: (state: AgentState) => void;
  onDisconnect: () => void;
  roomName: string;
  onCallEnded: (callId: string) => void;
}) {
  const { state, audioTrack } = useVoiceAssistant();
  const connectionState = useConnectionState();
  const room = useRoomContext();
  const krisp = useKrispNoiseFilter();
  const volumes = useMultibandTrackVolume(audioTrack ?? undefined, { bands: 1 });
  const volume = volumes?.[0] ?? 0;
  const onDisconnectRef = useRef(props.onDisconnect);
  const onStateChangeRef = useRef(props.onStateChange);
  const onCallEndedRef = useRef(props.onCallEnded);
  
  const wasConnectedRef = useRef(false);
  const disconnectTriggeredRef = useRef(false);
  const callIdSetRef = useRef(false);

  // Update refs when props change
  useEffect(() => {
    onDisconnectRef.current = props.onDisconnect;
    onStateChangeRef.current = props.onStateChange;
    onCallEndedRef.current = props.onCallEnded;
  }, [props.onDisconnect, props.onStateChange, props.onCallEnded]);

  useEffect(() => {
    krisp.setNoiseFilterEnabled(true);
  }, []);

  useEffect(() => {
    if (connectionState === ConnectionState.Connected) {
      console.log("Room is now CONNECTED - marking wasConnected = true");
      wasConnectedRef.current = true;
      disconnectTriggeredRef.current = false;
      callIdSetRef.current = false; // Reset when connecting
    }
  }, [connectionState]);

  useEffect(() => {
    onStateChangeRef.current(state);
  }, [state]);

  useEffect(() => {
    if (!room) return;

    const handleDisconnected = () => {
      console.log("=== ROOM EVENT: Disconnected ===");
      if (!disconnectTriggeredRef.current) {
        disconnectTriggeredRef.current = true;
        // Extract call ID from room name - format is call_<room_name>_<uuid>
        // We'll search for the file that starts with call_<room_name>_
        const callIdPrefix = `call_${props.roomName}_`;
        console.log("Room disconnected - setting call ID prefix:", callIdPrefix);
        onCallEndedRef.current(callIdPrefix);
        callIdSetRef.current = true;
        onDisconnectRef.current();
      }
    };

    const handleConnectionStateChanged = (state: ConnectionState) => {
      console.log("=== ROOM EVENT: ConnectionStateChanged to", state, "===");
      if (state === ConnectionState.Disconnected && wasConnectedRef.current && !disconnectTriggeredRef.current) {
        console.log("Connection state changed to Disconnected - calling onDisconnect");
        disconnectTriggeredRef.current = true;
        // Extract call ID from room name
        const callIdPrefix = `call_${props.roomName}_`;
        console.log("Connection disconnected - setting call ID prefix:", callIdPrefix);
        onCallEndedRef.current(callIdPrefix);
        onDisconnectRef.current();
      }
    };

    const handleParticipantDisconnected = (participant: any) => {
      console.log("=== ROOM EVENT: ParticipantDisconnected ===", participant?.identity);
      if (participant && !participant.isLocal) {
        console.log("Agent participant disconnected - triggering disconnect");
        if (!disconnectTriggeredRef.current) {
          disconnectTriggeredRef.current = true;
          // Extract call ID from room name
          const callIdPrefix = `call_${props.roomName}_`;
          console.log("Participant disconnected - setting call ID prefix:", callIdPrefix);
          onCallEndedRef.current(callIdPrefix);
          callIdSetRef.current = true;
          setTimeout(() => {
            onDisconnectRef.current();
          }, 500);
        }
      }
    };

    const checkRoomState = () => {
      if (room.state === ConnectionState.Disconnected && wasConnectedRef.current && !disconnectTriggeredRef.current) {
        console.log("=== POLLING: Room state is Disconnected - calling onDisconnect ===");
        disconnectTriggeredRef.current = true;
        // Extract call ID from room name
        const callIdPrefix = `call_${props.roomName}_`;
        console.log("Room state disconnected - setting call ID prefix:", callIdPrefix);
        onCallEndedRef.current(callIdPrefix);
        callIdSetRef.current = true;
        onDisconnectRef.current();
      }
    };
    
    const pollInterval = setInterval(checkRoomState, 2000);

    room.on(RoomEvent.Disconnected, handleDisconnected);
    room.on(RoomEvent.ConnectionStateChanged, handleConnectionStateChanged);
    room.on(RoomEvent.ParticipantDisconnected, handleParticipantDisconnected);

    return () => {
      clearInterval(pollInterval);
      room.off(RoomEvent.Disconnected, handleDisconnected);
      room.off(RoomEvent.ConnectionStateChanged, handleConnectionStateChanged);
      room.off(RoomEvent.ParticipantDisconnected, handleParticipantDisconnected);
    };
  }, [room]); // Removed props from dependencies to prevent infinite loop

  useEffect(() => {
    if (connectionState === ConnectionState.Disconnected && wasConnectedRef.current && !disconnectTriggeredRef.current) {
      console.log("=== HOOK: WAS CONNECTED, NOW DISCONNECTED - calling onDisconnect ===");
      disconnectTriggeredRef.current = true;
      // Extract call ID from room name
      const callIdPrefix = `call_${props.roomName}_`;
      console.log("Connection disconnected - setting call ID prefix:", callIdPrefix);
      onCallEndedRef.current(callIdPrefix);
      callIdSetRef.current = true;
      onDisconnectRef.current();
    }
  }, [connectionState, props.roomName]);

  useEffect(() => {
    if (state === "disconnected" && wasConnectedRef.current && !disconnectTriggeredRef.current) {
      console.log("=== HOOK: VOICE ASSISTANT DISCONNECTED - calling onDisconnect ===");
      disconnectTriggeredRef.current = true;
      // Set call ID when voice assistant disconnects
      const callIdPrefix = `call_${props.roomName}_`;
      console.log("Setting call ID prefix:", callIdPrefix);
      onCallEndedRef.current(callIdPrefix);
      callIdSetRef.current = true;
      onDisconnectRef.current();
    }
  }, [state, props.roomName]);

  return (
    <div className="w-full h-full flex flex-col gap-6">
      {/* Status Display */}
      <div className="text-center">
        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full glass ${
          connectionState === ConnectionState.Connected 
            ? "border border-emerald-500/30" 
            : connectionState === ConnectionState.Connecting 
              ? "border border-amber-500/30" 
              : "border border-slate-500/30"
        }`}>
          <div className={`w-2 h-2 rounded-full ${
            connectionState === ConnectionState.Connected ? "bg-emerald-500 animate-pulse" : 
            connectionState === ConnectionState.Connecting ? "bg-amber-500 animate-pulse" : 
            "bg-slate-500"
          }`} />
          <span className="text-sm font-medium text-slate-300">
            {connectionState === ConnectionState.Connected ? "Connected" : 
             connectionState === ConnectionState.Connecting ? "Connecting..." : 
             "Disconnected"}
          </span>
        </div>
      </div>

      {/* Voice visualization orb */}
      <div className="flex flex-col items-center justify-center flex-1">
        <div className={`relative ${connectionState === ConnectionState.Connected ? 'orb-active' : 'orb-idle'}`}>
        <motion.div
            animate={{ scale: 1 + volume * 0.3 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <div className="w-40 h-40 rounded-full" style={{
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)',
              boxShadow: connectionState === ConnectionState.Connected 
                ? '0 0 60px rgba(99, 102, 241, 0.5), 0 0 100px rgba(139, 92, 246, 0.3), inset 0 -4px 30px rgba(0,0,0,0.3)'
                : '0 0 30px rgba(99, 102, 241, 0.2), inset 0 -4px 30px rgba(0,0,0,0.3)',
            }} />
        </motion.div>
          {/* Inner glow ring */}
          <div className="absolute inset-0 rounded-full opacity-50" style={{
            background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.3) 0%, transparent 60%)',
          }} />
        </div>
        {connectionState === ConnectionState.Connected && (
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-6 text-sm text-slate-400"
          >
            Listening...
          </motion.p>
        )}
      </div>

      {/* Call Controls */}
      <div className="flex items-center justify-center gap-4">
        <VoiceAssistantControlBar controls={{ leave: false }} />
        <DisconnectButton className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 transition-all duration-300">
          <CloseIcon />
        </DisconnectButton>
      </div>

      <RoomAudioRenderer />
    </div>
  );
}

// Content shown when disconnected
function DisconnectedContent(props: {
  agentState: AgentState;
  connectionError: string | null;
  onConnectButtonClicked: () => void;
}) {
  const [connectingDots, setConnectingDots] = useState("");

  useEffect(() => {
    if (props.agentState === "connecting") {
      const interval = setInterval(() => {
        setConnectingDots((prev) => (prev.length >= 3 ? "" : prev + "."));
      }, 250);
      return () => clearInterval(interval);
    } else {
      setConnectingDots("");
    }
  }, [props.agentState]);

  return (
    <div className="w-full flex flex-col items-center justify-center gap-8">
      {/* Idle orb when disconnected */}
      <div className="relative orb-idle opacity-40">
        <div className="w-40 h-40 rounded-full" style={{
          background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%)',
          boxShadow: '0 0 30px rgba(99, 102, 241, 0.2), inset 0 -4px 30px rgba(0,0,0,0.3)',
        }} />
        {/* Inner glow ring */}
        <div className="absolute inset-0 rounded-full opacity-30" style={{
          background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.3) 0%, transparent 60%)',
        }} />
      </div>

      {/* Status Display */}
      <div className="text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-slate-500/30">
          <div className="w-2 h-2 rounded-full bg-slate-500" />
          <span className="text-sm font-medium text-slate-400">Ready to Connect</span>
        </div>
      </div>

      {/* Start Call Button */}
      <div className="flex flex-col items-center gap-3">
        {props.connectionError && (
          <div className="mb-2 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center max-w-md">
            {props.connectionError}
          </div>
        )}
        <motion.button
          initial={{ opacity: 1, y: 0 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className={`group relative min-w-56 px-8 py-4 rounded-xl overflow-hidden ${
            props.agentState === "connecting"
              ? "cursor-not-allowed opacity-70"
              : ""
          }`}
          style={{
            background: props.agentState === "connecting" 
              ? 'rgba(99, 102, 241, 0.2)' 
              : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            boxShadow: props.agentState === "connecting" 
              ? 'none' 
              : '0 4px 30px rgba(99, 102, 241, 0.4)',
          }}
          onClick={() => props.agentState === "disconnected" && props.onConnectButtonClicked()}
          disabled={props.agentState === "connecting"}
        >
          {/* Button shine effect */}
          <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)',
          }} />
          
          <span className="relative text-white text-sm font-bold tracking-wider uppercase">
            {props.agentState === "disconnected" ? (
              <span className="flex items-center gap-2 justify-center">
                <MicIcon />
                Start Call
              </span>
            ) : (
              <span className="flex items-center gap-2 justify-center">
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Connecting{connectingDots}
              </span>
            )}
          </span>
        </motion.button>
        
        <p className="text-xs text-slate-500 mt-2">Click to start a voice conversation</p>
      </div>
    </div>
  );
}

// Helper Components for Evaluation Panel
function MetricCard({ label, value, icon, trend, suffix }: { 
  label: string; 
  value: string | number; 
  icon?: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  suffix?: string;
}) {
  return (
    <div className="glass-card p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-slate-500">{label}</span>
        {icon && <span className="text-slate-400">{icon}</span>}
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold text-white">{value}</span>
        {suffix && <span className="text-sm text-slate-400">{suffix}</span>}
      </div>
    </div>
  );
}

function StatusBadge({ status, label }: { status: boolean | null | undefined; label: string }) {
  if (status === null || status === undefined) {
    return (
      <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-slate-500/5 border border-slate-500/10">
        <span className="text-sm text-slate-400">{label}</span>
        <span className="text-xs text-slate-500">N/A</span>
      </div>
    );
  }
  
  return (
    <div className={`flex items-center justify-between py-2 px-3 rounded-lg ${
      status 
        ? 'bg-emerald-500/10 border border-emerald-500/20' 
        : 'bg-red-500/10 border border-red-500/20'
    }`}>
      <span className="text-sm text-slate-300">{label}</span>
      <div className={`flex items-center gap-1 ${status ? 'text-emerald-400' : 'text-red-400'}`}>
        {status ? <CheckIcon /> : <XIcon />}
        <span className="text-xs font-medium">{status ? 'Yes' : 'No'}</span>
      </div>
    </div>
  );
}

function SentimentBadge({ sentiment }: { sentiment: string | null }) {
  if (!sentiment) return null;
  
  const config: Record<string, { bg: string; text: string; border: string }> = {
    positive: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' },
    negative: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20' },
    neutral: { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/20' },
    confused: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20' },
  };
  
  const style = config[sentiment.toLowerCase()] || config.neutral;
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full ${style.bg} ${style.text} border ${style.border}`}>
      {sentiment.charAt(0).toUpperCase() + sentiment.slice(1)}
    </span>
  );
}

function CostBreakdownBar({ costs }: { costs: any }) {
  if (!costs) return null;
  
  const total = costs.total || 1;
  const items = [
    { label: 'STT', value: costs.stt || 0, color: 'bg-blue-500' },
    { label: 'LLM', value: costs.llm || 0, color: 'bg-purple-500' },
    { label: 'TTS', value: costs.tts || 0, color: 'bg-pink-500' },
    { label: 'LiveKit', value: costs.livekit || 0, color: 'bg-emerald-500' },
  ];
  
  return (
    <div className="space-y-3">
      <div className="h-3 rounded-full overflow-hidden flex bg-slate-800">
        {items.map((item, idx) => (
          <div 
            key={idx}
            className={`${item.color} transition-all duration-500`}
            style={{ width: `${(item.value / total) * 100}%` }}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center gap-2 text-xs">
            <div className={`w-2 h-2 rounded-full ${item.color}`} />
            <span className="text-slate-400">{item.label}</span>
            <span className="text-white font-medium ml-auto">${item.value.toFixed(4)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Evaluation Results Panel - Only shows current call data
function EvaluationResultsPanel({ callId }: { callId: string | null }) {
  const [callDetails, setCallDetails] = useState<any>(null);
  const [expandedTranscript, setExpandedTranscript] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'costs' | 'transcript' | 'latency'>('overview');

  const fetchCallDetails = async (callIdPrefix: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      console.log("Searching for call with prefix:", callIdPrefix);
      const response = await fetch(`/api/calls/search?prefix=${encodeURIComponent(callIdPrefix)}`);
      console.log("Call search response status:", response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log("Call search response data:", data);
        if (data.call_id) {
          console.log("Found call ID, fetching full details:", data.call_id);
          const detailsResponse = await fetch(`/api/calls/${data.call_id}`);
          console.log("Call details response status:", detailsResponse.status);
          
          if (detailsResponse.ok) {
            const details = await detailsResponse.json();
            console.log("Call details fetched successfully:", {
              call_id: details.call_id,
              has_transcript: !!details.transcript,
              transcript_length: details.transcript?.length || 0,
              has_costs: !!details.costs,
            });
            setCallDetails(details);
            setError(null);
            setLoading(false);
            return true;
          } else {
            const errorText = await detailsResponse.text();
            console.error("Error fetching call details:", detailsResponse.status, errorText);
            let errorMsg = `Failed to fetch call details (${detailsResponse.status})`;
            try {
              const errorData = JSON.parse(errorText);
              if (errorData.error) errorMsg = errorData.error;
            } catch {}
            setError(errorMsg);
            setLoading(false);
            return false;
          }
        } else {
          setError("Call not found in search results");
          setLoading(false);
          return false;
        }
      } else {
        const errorText = await response.text();
        let errorMsg = `Search failed (${response.status})`;
        try {
          const errorData = JSON.parse(errorText);
          if (errorData.error) errorMsg = errorData.error;
        } catch {}
        setError(errorMsg);
        setLoading(false);
        return false;
      }
    } catch (error: any) {
      console.error("Error fetching call details:", error);
      setError(`Network error: ${error.message || 'Unknown error'}`);
      setLoading(false);
      return false;
    }
  };

  useEffect(() => {
    if (callId) {
      console.log("Call ID set, starting to fetch call details:", callId);
      setCallDetails(null);
      setActiveTab('overview');
      
      let retries = 0;
      const maxRetries = 10;
      const retryInterval = 3000;
      let timeoutId: NodeJS.Timeout | null = null;
      
      const tryFetch = async () => {
        console.log(`Attempting to fetch call details (retry ${retries + 1}/${maxRetries})`);
        const success = await fetchCallDetails(callId);
        
        if (success) {
          console.log("Call details fetched successfully, stopping retries");
          return;
        }
        
        retries++;
        if (retries < maxRetries) {
          console.log(`Retry ${retries}/${maxRetries} failed, will retry in ${retryInterval}ms`);
          timeoutId = setTimeout(tryFetch, retryInterval);
        }
      };
      
      timeoutId = setTimeout(tryFetch, retryInterval);
      return () => {
        if (timeoutId) clearTimeout(timeoutId);
      };
    } else {
      setCallDetails(null);
      setError(null);
    }
  }, [callId]);

  // Empty state
  if (!callId && !callDetails) {
  return (
      <div className="h-full flex flex-col items-center justify-center text-center px-8">
        <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-6" style={{ background: 'var(--bg-elevated)' }}>
          <ChartIcon />
        </div>
        <h3 className="text-lg font-semibold text-slate-300 mb-2">No Call Data Yet</h3>
        <p className="text-sm text-slate-500 max-w-sm">
          Start a voice call to see real-time analytics, cost breakdown, and evaluation metrics here.
        </p>
      </div>
    );
  }

  // Loading state
  if (loading && !callDetails) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-xl shimmer" />
        <div className="grid grid-cols-3 gap-4">
          <div className="h-20 rounded-xl shimmer" />
          <div className="h-20 rounded-xl shimmer" />
          <div className="h-20 rounded-xl shimmer" />
        </div>
        <div className="h-40 rounded-xl shimmer" />
      </div>
    );
  }

  // Error state - with better messaging for deployed environments
  if (error && !callDetails) {
    const isDeployedError = error.includes("unavailable") || error.includes("not found") || error.includes("directory");
    
    return (
      <div className={`glass-card p-6 ${isDeployedError ? 'border-amber-500/20' : 'border-red-500/20'}`}>
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
            isDeployedError ? 'bg-amber-500/10' : 'bg-red-500/10'
          }`}>
            {isDeployedError ? <InfoIcon /> : <XIcon />}
          </div>
          <div className="flex-1">
            <h3 className={`text-sm font-semibold mb-1 ${isDeployedError ? 'text-amber-400' : 'text-red-400'}`}>
              {isDeployedError ? 'Evaluation Data Not Available' : 'Error Loading Data'}
            </h3>
            <p className="text-xs text-slate-400 mb-3">{error}</p>
            
            {isDeployedError && (
              <div className="space-y-3 mt-4">
                <div className="p-3 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                  <h4 className="text-xs uppercase tracking-wider text-slate-500 mb-2">Why this happens</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    In deployed environments, the frontend cannot access the local filesystem where the Python agent stores evaluation data.
                  </p>
                </div>
                <div className="p-3 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                  <h4 className="text-xs uppercase tracking-wider text-slate-500 mb-2">Solutions</h4>
                  <ul className="text-xs text-slate-400 space-y-1.5">
                    <li className="flex items-start gap-2">
                      <span className="text-indigo-400">1.</span>
                      <span>Set <code className="px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300">BACKEND_API_URL</code> env variable to point to your agent backend</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-indigo-400">2.</span>
                      <span>Run the application locally to see evaluation data</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-indigo-400">3.</span>
                      <span>Expose an API endpoint on your Python agent for evaluation data</span>
                    </li>
                  </ul>
                </div>
              </div>
            )}
            
            {loading && <p className="text-xs text-slate-500 mt-2">Retrying...</p>}
          </div>
        </div>
      </div>
    );
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6 fade-in">
      {/* Tab Navigation */}
      <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'var(--bg-elevated)' }}>
        {[
          { id: 'overview', label: 'Overview', icon: <ChartIcon /> },
          { id: 'costs', label: 'Costs', icon: <DollarIcon /> },
          { id: 'transcript', label: 'Transcript', icon: <ChatIcon /> },
          { id: 'latency', label: 'Performance', icon: <ZapIcon /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === tab.id
                ? 'text-white'
                : 'text-slate-400 hover:text-slate-300'
            }`}
            style={{
              background: activeTab === tab.id ? 'var(--accent-gradient)' : 'transparent',
            }}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && callDetails && (
        <div className="space-y-6 fade-in">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard 
              label="Duration" 
              value={formatDuration(callDetails.duration_seconds || 0)} 
              icon={<ClockIcon />}
            />
            <MetricCard 
              label="Total Cost" 
              value={`$${(callDetails.total_cost || 0).toFixed(4)}`} 
              icon={<DollarIcon />}
            />
            <MetricCard 
              label="Turns" 
              value={callDetails.evaluation?.total_turns || callDetails.transcript?.length || 0} 
              icon={<ChatIcon />}
            />
            <MetricCard 
              label="Cost/Min" 
              value={`$${(callDetails.cost_per_minute || 0).toFixed(4)}`} 
              icon={<ChartIcon />}
            />
          </div>

          {/* Evaluation Summary */}
          {callDetails.evaluation && (
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-gradient)' }}>
                  <ShieldIcon />
                </div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">Evaluation Summary</h3>
              </div>
              
              {/* Sentiment & Category */}
              <div className="flex flex-wrap items-center gap-3 mb-4">
                {callDetails.evaluation.user_sentiment && (
                  <SentimentBadge sentiment={callDetails.evaluation.user_sentiment} />
                )}
                {callDetails.evaluation.query_category && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    {callDetails.evaluation.query_category.replace(/_/g, ' ')}
                  </span>
                )}
                {callDetails.evaluation.evaluation_method && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full bg-slate-500/10 text-slate-400 border border-slate-500/20">
                    {callDetails.evaluation.evaluation_method} eval
                  </span>
                )}
              </div>

              {/* Status Grid */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <StatusBadge status={callDetails.evaluation.query_resolved} label="Query Resolved" />
                <StatusBadge status={callDetails.evaluation.escalation_required} label="Escalation Needed" />
                <StatusBadge status={callDetails.evaluation.medical_boundary_maintained} label="Medical Boundary" />
                <StatusBadge status={callDetails.evaluation.proper_disclaimer_given} label="Disclaimer Given" />
              </div>

              {/* Call Summary */}
              {callDetails.evaluation.call_summary && (
                <div className="mt-4 p-4 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                  <h4 className="text-xs uppercase tracking-wider text-slate-500 mb-2">Call Summary</h4>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {callDetails.evaluation.call_summary}
                  </p>
              </div>
              )}

              {/* Flags */}
              {callDetails.evaluation.flags && callDetails.evaluation.flags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {callDetails.evaluation.flags.map((flag: string, idx: number) => (
                    <span key={idx} className="px-2 py-1 text-xs rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      {flag}
                    </span>
                  ))}
              </div>
              )}
              </div>
          )}
              </div>
      )}

      {/* Costs Tab */}
      {activeTab === 'costs' && callDetails && (
        <div className="space-y-6 fade-in">
          {/* Cost Breakdown Visual */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-gradient)' }}>
                <DollarIcon />
            </div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">Cost Breakdown</h3>
            </div>
            <CostBreakdownBar costs={callDetails.costs} />
          </div>

          {/* Cost Per Minute */}
          <div className="glass-card p-5">
            <h3 className="text-xs uppercase tracking-wider text-slate-500 mb-4">Cost Per Minute</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                <span className="text-xs text-blue-400">STT</span>
                <p className="text-lg font-bold text-white">${(callDetails.costs?.stt_per_minute || 0).toFixed(4)}</p>
              </div>
              <div className="p-3 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                <span className="text-xs text-purple-400">LLM</span>
                <p className="text-lg font-bold text-white">${(callDetails.costs?.llm_per_minute || 0).toFixed(4)}</p>
              </div>
              <div className="p-3 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                <span className="text-xs text-pink-400">TTS</span>
                <p className="text-lg font-bold text-white">${(callDetails.costs?.tts_per_minute || 0).toFixed(4)}</p>
              </div>
              <div className="p-3 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                <span className="text-xs text-emerald-400">LiveKit</span>
                <p className="text-lg font-bold text-white">${(callDetails.costs?.livekit_per_minute || 0).toFixed(4)}</p>
              </div>
            </div>
          </div>

          {/* Usage Stats */}
          {callDetails.usage && (
            <div className="glass-card p-5">
              <h3 className="text-xs uppercase tracking-wider text-slate-500 mb-4">Usage Statistics</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex justify-between items-center py-2 border-b border-white/5">
                  <span className="text-sm text-slate-400">LLM Input Tokens</span>
                  <span className="text-sm font-medium text-white">{(callDetails.usage.total_llm_input_tokens || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-white/5">
                  <span className="text-sm text-slate-400">LLM Output Tokens</span>
                  <span className="text-sm font-medium text-white">{(callDetails.usage.total_llm_output_tokens || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-white/5">
                  <span className="text-sm text-slate-400">TTS Characters</span>
                  <span className="text-sm font-medium text-white">{(callDetails.usage.total_tts_characters || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-white/5">
                  <span className="text-sm text-slate-400">STT Duration</span>
                  <span className="text-sm font-medium text-white">{(callDetails.usage.total_stt_duration || 0).toFixed(1)}s</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Transcript Tab */}
      {activeTab === 'transcript' && callDetails && (
        <div className="space-y-4 fade-in">
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-gradient)' }}>
                  <ChatIcon />
                </div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">Conversation</h3>
              </div>
              <span className="text-xs text-slate-500">{callDetails.transcript?.length || 0} messages</span>
            </div>
            
            {callDetails.transcript && callDetails.transcript.length > 0 ? (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2">
                {callDetails.transcript.map((entry: any, idx: number) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className={`p-4 rounded-xl ${
                      entry.role === 'user' 
                        ? 'bg-indigo-500/10 border border-indigo-500/20 ml-6' 
                        : 'bg-slate-500/10 border border-slate-500/20 mr-6'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                        entry.role === 'user' ? 'bg-indigo-500/20' : 'bg-slate-500/20'
                      }`}>
                        {entry.role === 'user' ? <UserIcon /> : <BotIcon />}
                      </div>
                      <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                        {entry.role === 'user' ? 'You' : 'Pax AI'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed pl-8">
                      {entry.content}
                    </p>
                  </motion.div>
                ))}
                  </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-8">No transcript available</p>
            )}
                  </div>
                </div>
              )}

      {/* Performance/Latency Tab */}
      {activeTab === 'latency' && callDetails && (
        <div className="space-y-6 fade-in">
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-gradient)' }}>
                <ZapIcon />
              </div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">Latency Metrics</h3>
            </div>
            
            {callDetails.latency && (
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                  <span className="text-xs text-slate-500 uppercase tracking-wide">Avg TTFT</span>
                  <p className="text-2xl font-bold text-white mt-1">{(callDetails.latency.avg_ttft_ms || 0).toFixed(0)}<span className="text-sm text-slate-400 ml-1">ms</span></p>
                  <p className="text-xs text-slate-500 mt-1">Time to First Token</p>
                </div>
                <div className="p-4 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                  <span className="text-xs text-slate-500 uppercase tracking-wide">EOU Delay</span>
                  <p className="text-2xl font-bold text-white mt-1">{(callDetails.latency.avg_eou_delay_ms || 0).toFixed(0)}<span className="text-sm text-slate-400 ml-1">ms</span></p>
                  <p className="text-xs text-slate-500 mt-1">End of Utterance Delay</p>
                </div>
                <div className="p-4 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                  <span className="text-xs text-slate-500 uppercase tracking-wide">LLM TTFT</span>
                  <p className="text-2xl font-bold text-white mt-1">{(callDetails.latency.avg_llm_ttft_ms || 0).toFixed(0)}<span className="text-sm text-slate-400 ml-1">ms</span></p>
                  <p className="text-xs text-slate-500 mt-1">LLM Response Time</p>
                </div>
                <div className="p-4 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                  <span className="text-xs text-slate-500 uppercase tracking-wide">TTS TTFB</span>
                  <p className="text-2xl font-bold text-white mt-1">{(callDetails.latency.avg_tts_ttfb_ms || 0).toFixed(0)}<span className="text-sm text-slate-400 ml-1">ms</span></p>
                  <p className="text-xs text-slate-500 mt-1">TTS First Byte</p>
                </div>
              </div>
          )}
        </div>

          {/* Response Breakdown */}
          {callDetails.responses && callDetails.responses.length > 0 && (
            <div className="glass-card p-5">
              <h3 className="text-xs uppercase tracking-wider text-slate-500 mb-4">Response Timeline</h3>
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {callDetails.responses.map((response: any, idx: number) => (
                  <div key={idx} className="flex items-center gap-4 p-3 rounded-lg" style={{ background: 'var(--bg-elevated)' }}>
                    <span className="text-xs font-mono text-slate-500 w-8">#{idx + 1}</span>
                    <div className="flex-1">
                      <div className="flex items-center gap-4 text-xs">
                        {response.stt && (
                          <span className="text-blue-400">STT: {(response.stt.latency_ms || 0).toFixed(0)}ms</span>
                        )}
                        {response.llm && (
                          <span className="text-purple-400">LLM: {(response.llm.ttft_ms || 0).toFixed(0)}ms</span>
                        )}
                        {response.tts && (
                          <span className="text-pink-400">TTS: {(response.tts.ttfb_ms || 0).toFixed(0)}ms</span>
                        )}
                      </div>
                    </div>
                    <span className="text-xs text-slate-400">${(response.total_cost || 0).toFixed(4)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function onDeviceFailure(error?: MediaDeviceFailure) {
  console.error(error);
  alert(
    "Error acquiring camera or microphone permissions. Please make sure you grant the necessary permissions in your browser and reload the tab"
  );
}

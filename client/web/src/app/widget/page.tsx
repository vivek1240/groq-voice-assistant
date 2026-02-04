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
    <main className="h-screen w-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
            Pax Voice AI
          </h1>
          <p className="text-slate-400 text-sm mt-1">Tap to start talking</p>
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

  // Visualization bars
  const barCount = 5;
  const bars = Array.from({ length: barCount });

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      {/* Animated Circle/Bars */}
      <div className="relative w-32 h-32 flex items-center justify-center">
        {isConnected ? (
          // Speaking animation
          <div className="flex items-end justify-center gap-1 h-20">
            {bars.map((_, i) => (
              <motion.div
                key={i}
                className="w-2 bg-gradient-to-t from-cyan-500 to-blue-400 rounded-full"
                animate={{
                  height: state === "speaking" 
                    ? [20, 40 + Math.random() * 30, 20]
                    : state === "listening"
                    ? [15, 25 + Math.random() * 15, 15]
                    : [10, 10, 10],
                }}
                transition={{
                  duration: 0.3 + Math.random() * 0.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.1,
                }}
              />
            ))}
          </div>
        ) : (
          // Idle/Connecting state
          <motion.div
            className={`w-24 h-24 rounded-full flex items-center justify-center ${
              isConnecting
                ? "bg-gradient-to-br from-yellow-500 to-orange-500"
                : "bg-gradient-to-br from-cyan-500 to-blue-600 cursor-pointer hover:from-cyan-400 hover:to-blue-500"
            }`}
            animate={isConnecting ? { scale: [1, 1.1, 1] } : {}}
            transition={isConnecting ? { duration: 1, repeat: Infinity } : {}}
            onClick={!isConnecting ? onConnect : undefined}
            whileHover={!isConnecting ? { scale: 1.05 } : {}}
            whileTap={!isConnecting ? { scale: 0.95 } : {}}
          >
            {isConnecting ? (
              <motion.div
                className="w-8 h-8 border-3 border-white border-t-transparent rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
            ) : (
              <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
              </svg>
            )}
          </motion.div>
        )}
      </div>

      {/* Status Text */}
      <div className="text-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={isConnected ? state : agentState}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="text-slate-300 text-sm font-medium"
          >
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
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Disconnect Button */}
      {isConnected && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <VoiceAssistantControlBar />
        </motion.div>
      )}
    </div>
  );
}

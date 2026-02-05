import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { accessSync as accessSyncSync } from "fs";
import { join, resolve } from "path";

export const revalidate = 0; // Don't cache

// Check if we're in a deployed/production environment without filesystem access
const isDeployed = process.env.VERCEL || process.env.DEPLOYED || process.env.NODE_ENV === "production";

// Backend API URL for deployed environments (set this in your deployment env vars)
const BACKEND_API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_BACKEND_API_URL;

// Path to agent directory - use absolute path resolution
function getAgentDir(): string | null {
  const cwd = process.cwd();
  console.log("getAgentDir: Current working directory:", cwd);
  
  const possiblePaths = [
    resolve(cwd, "..", "..", "agent"), // client/web -> root/agent
    resolve(cwd, "..", "agent"), // client -> root/agent
    resolve(cwd, "agent"), // root -> root/agent
    resolve(cwd, "..", "..", "..", "agent"), // nested -> root/agent
  ];
  
  // Also check environment variable for custom path
  if (process.env.AGENT_DATA_PATH) {
    possiblePaths.unshift(process.env.AGENT_DATA_PATH);
  }
  
  for (const agentPath of possiblePaths) {
    try {
      const metricsPath = join(agentPath, "metrics");
      console.log(`getAgentDir: Trying: ${agentPath} -> ${metricsPath}`);
      accessSyncSync(metricsPath);
      console.log(`getAgentDir: SUCCESS - Found metrics at: ${metricsPath}`);
      return agentPath;
    } catch (err: any) {
      console.log(`getAgentDir: FAILED - ${err.message}`);
      continue;
    }
  }
  
  console.log("getAgentDir: No valid agent directory found");
  return null;
}

// Get labs evaluations directory (where evaluation JSON files are stored)
function getLabsEvaluationsDir(): string | null {
  const agentDir = getAgentDir();
  return agentDir ? join(agentDir, "labs_evaluations") : null;
}

// Get metrics directory (for cost breakdown if needed)
function getMetricsDir(): string | null {
  const agentDir = getAgentDir();
  return agentDir ? join(agentDir, "metrics") : null;
}

export async function GET(
  request: Request,
  { params }: { params: { callId: string } }
) {
  try {
    const callId = params.callId;
    console.log("Call details API: Looking for call ID:", callId);
    console.log("Call details API: isDeployed:", isDeployed);

    // Option 1: Use backend API if configured (for deployed environments)
    if (BACKEND_API_URL) {
      console.log("Call details API: Using backend API:", BACKEND_API_URL);
      try {
        const response = await fetch(`${BACKEND_API_URL}/api/calls/${encodeURIComponent(callId)}`);
        if (response.ok) {
          const data = await response.json();
          return NextResponse.json(data);
        }
        console.log("Call details API: Backend API returned:", response.status);
      } catch (backendError) {
        console.error("Call details API: Backend API error:", backendError);
      }
    }

    // Option 2: Try to read from local filesystem
    const LABS_EVAL_DIR = getLabsEvaluationsDir();
    const METRICS_DIR = getMetricsDir();

    // Check if filesystem is accessible
    if (!LABS_EVAL_DIR || !METRICS_DIR) {
      const message = isDeployed 
        ? "Evaluation data is not available in deployed mode. Set BACKEND_API_URL environment variable to connect to your agent backend."
        : "Agent data directory not found. Make sure the Python agent has generated evaluation files.";
      
      return NextResponse.json(
        { 
          error: "Evaluation data unavailable",
          message,
          hint: isDeployed 
            ? "Add BACKEND_API_URL=https://your-agent-backend.com to your environment variables"
            : "Run a call first to generate evaluation data",
          isDeployed,
          call_id: callId,
        },
        { status: 503 }
      );
    }

    console.log("Call details API: Current working directory:", process.cwd());
    console.log("Call details API: Labs evaluations directory:", LABS_EVAL_DIR);
    console.log("Call details API: Metrics directory:", METRICS_DIR);

    // Read evaluation JSON file (source of CSV data)
    const evalFile = join(LABS_EVAL_DIR, `${callId}_labs_eval.json`);
    console.log("Call details API: Evaluation file path:", evalFile);
    
    let evaluation: any = null;
    try {
      const evalContent = await readFile(evalFile, "utf-8");
      evaluation = JSON.parse(evalContent);
      console.log("Call details API: Successfully loaded evaluation data");
    } catch (error: any) {
      console.log(`Call details API: Evaluation file not found: ${error.message}`);
      // Continue - we'll try metrics file for cost data
    }

    // Read metrics JSON file (source of cost CSV data)
    const metricsFile = join(METRICS_DIR, `${callId}.json`);
    console.log("Call details API: Metrics file path:", metricsFile);
    
    let metrics: any = null;
    try {
      const metricsContent = await readFile(metricsFile, "utf-8");
      metrics = JSON.parse(metricsContent);
      console.log("Call details API: Successfully loaded metrics data");
    } catch (error: any) {
      console.log(`Call details API: Metrics file not found: ${error.message}`);
    }

    // If neither file exists, return error with details
    if (!evaluation && !metrics) {
      console.error("Call details API: Neither evaluation nor metrics file found");
      console.error(`  Tried evaluation file: ${evalFile}`);
      console.error(`  Tried metrics file: ${metricsFile}`);
      return NextResponse.json(
        { 
          error: "Call not found",
          details: {
            evaluation_file: evalFile,
            metrics_file: metricsFile,
            call_id: callId
          }
        },
        { status: 404 }
      );
    }

    // Prefer evaluation data for transcript and basic info, fallback to metrics
    const callData = evaluation || metrics;
    const duration_seconds = callData.duration_seconds || 0;
    const duration_minutes = duration_seconds / 60;
    
    // Extract transcript from evaluation (preferred) or metrics
    const transcript = evaluation?.conversation_transcript || metrics?.conversation_transcript || [];

    // Get cost data from metrics (has breakdown) or evaluation (has total only)
    const total_cost = metrics?.total_cost || evaluation?.total_cost || 0;
    const stt_cost = metrics?.total_stt_cost || 0;
    const llm_cost = metrics?.total_llm_cost || 0;
    const tts_cost = metrics?.total_tts_cost || 0;
    const livekit_cost = metrics?.total_livekit_cost || 0;
    
    const cost_per_minute = duration_minutes > 0 ? total_cost / duration_minutes : 0;

    // Extract evaluation/core metrics
    const core_metrics = evaluation?.core_metrics || {};
    const domain_metrics = evaluation?.domain_metrics || {};
    const compliance_metrics = evaluation?.compliance_metrics || {};
    const additional_info = evaluation?.additional_info || metrics?.additional_info || {};

    // Get latency metrics from metrics file
    const avg_eou_delay_ms = metrics?.avg_eou_delay_ms || 0;
    const avg_llm_ttft_ms = metrics?.avg_llm_ttft_ms || 0;
    const avg_tts_ttfb_ms = metrics?.avg_tts_ttfb_ms || 0;
    const avg_ttft_ms = metrics?.avg_ttft_ms || 0;

    // Get token/character usage from metrics
    const total_llm_input_tokens = metrics?.total_llm_input_tokens || 0;
    const total_llm_output_tokens = metrics?.total_llm_output_tokens || 0;
    const total_tts_characters = metrics?.total_tts_characters || 0;
    const total_stt_duration = metrics?.total_stt_duration || 0;

    const result = {
      call_id: callData.call_id,
      timestamp: callData.timestamp || callData.start_timestamp,
      duration_seconds,
      duration_minutes,
      total_cost,
      cost_per_minute,
      total_responses: metrics?.responses?.length || 0,
      transcript,
      costs: {
        stt: stt_cost,
        llm: llm_cost,
        tts: tts_cost,
        livekit: livekit_cost,
        total: total_cost,
        stt_per_minute: duration_minutes > 0 ? stt_cost / duration_minutes : 0,
        llm_per_minute: duration_minutes > 0 ? llm_cost / duration_minutes : 0,
        tts_per_minute: duration_minutes > 0 ? tts_cost / duration_minutes : 0,
        livekit_per_minute: duration_minutes > 0 ? livekit_cost / duration_minutes : 0,
      },
      // Evaluation metrics
      evaluation: {
        user_sentiment: core_metrics.user_sentiment || null,
        call_summary: core_metrics.call_summary || evaluation?.notes || null,
        query_resolved: core_metrics.query_resolved ?? null,
        escalation_required: core_metrics.escalation_required ?? null,
        query_category: domain_metrics.query_category || null,
        testing_phase: domain_metrics.testing_phase || null,
        medical_boundary_maintained: compliance_metrics.medical_boundary_maintained ?? null,
        proper_disclaimer_given: compliance_metrics.proper_disclaimer_given ?? null,
        total_turns: additional_info.total_turns || transcript.length || 0,
        evaluation_method: additional_info.evaluation_method || null,
        flags: evaluation?.flags || [],
      },
      // Latency metrics
      latency: {
        avg_eou_delay_ms,
        avg_llm_ttft_ms,
        avg_tts_ttfb_ms,
        avg_ttft_ms,
      },
      // Usage metrics
      usage: {
        total_llm_input_tokens,
        total_llm_output_tokens,
        total_tts_characters,
        total_stt_duration,
      },
      // Per-response breakdown (if available)
      responses: metrics?.responses || [],
    };

    console.log("Call details API: Returning result:", {
      call_id: result.call_id,
      has_transcript: !!result.transcript && result.transcript.length > 0,
      transcript_length: result.transcript?.length || 0,
      has_costs: !!result.costs,
      total_cost: result.total_cost,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching call details:", error);
    return NextResponse.json(
      { error: "Failed to fetch call details" },
      { status: 500 }
    );
  }
}

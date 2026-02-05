import { NextResponse } from "next/server";
import { readdir } from "fs/promises";
import { join, resolve } from "path";
import { accessSync as accessSyncSync } from "fs";

export const revalidate = 0; // Don't cache

// Check if we're in a deployed/production environment without filesystem access
const isDeployed = process.env.VERCEL || process.env.DEPLOYED || process.env.NODE_ENV === "production";

// Backend API URL for deployed environments (set this in your deployment env vars)
const BACKEND_API_URL = process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_BACKEND_API_URL;

// Path to agent directory - use absolute path resolution
function getAgentDir(): string | null {
  const cwd = process.cwd();
  console.log("getAgentDir: Current working directory:", cwd);
  console.log("getAgentDir: isDeployed:", isDeployed);
  
  // Try to resolve from common locations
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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const prefix = searchParams.get("prefix");
    
    console.log("Search API: Looking for call with prefix:", prefix);
    
    if (!prefix) {
      return NextResponse.json(
        { error: "prefix parameter is required" },
        { status: 400 }
      );
    }

    // Option 1: Use backend API if configured (for deployed environments)
    if (BACKEND_API_URL) {
      console.log("Search API: Using backend API:", BACKEND_API_URL);
      try {
        const response = await fetch(`${BACKEND_API_URL}/api/calls/search?prefix=${encodeURIComponent(prefix)}`);
        if (response.ok) {
          const data = await response.json();
          return NextResponse.json(data);
        }
        console.log("Search API: Backend API returned:", response.status);
      } catch (backendError) {
        console.error("Search API: Backend API error:", backendError);
      }
    }

    // Option 2: Try to read from local filesystem
    const agentDir = getAgentDir();
    
    if (!agentDir) {
      // No filesystem access - return helpful message
      const message = isDeployed 
        ? "Evaluation data is not available in deployed mode. Set BACKEND_API_URL environment variable to connect to your agent backend, or run the application locally to access evaluation files."
        : "Agent data directory not found. Make sure the Python agent has generated evaluation files in the agent/labs_evaluations directory.";
      
      return NextResponse.json(
        { 
          error: "Evaluation data unavailable",
          message,
          hint: isDeployed 
            ? "Add BACKEND_API_URL=https://your-agent-backend.com to your environment variables"
            : "Run a call first to generate evaluation data",
          isDeployed,
        },
        { status: 503 }
      );
    }

    const LABS_EVAL_DIR = join(agentDir, "labs_evaluations");
    console.log("Search API: Labs evaluations directory:", LABS_EVAL_DIR);
    
    let evalFiles: string[] = [];
    try {
      evalFiles = await readdir(LABS_EVAL_DIR);
      console.log(`Search API: Found ${evalFiles.length} files in labs_evaluations directory`);
    } catch (error: any) {
      console.error("Error reading labs_evaluations directory:", error);
      return NextResponse.json(
        { 
          error: "Evaluation data directory not accessible",
          message: "The labs_evaluations directory exists but cannot be read. This may be a permissions issue.",
          path: LABS_EVAL_DIR,
        },
        { status: 500 }
      );
    }

    // Find file that starts with the prefix and ends with _labs_eval.json
    const matchingFile = evalFiles.find((file) => 
      file.startsWith(prefix) && file.endsWith("_labs_eval.json")
    );

    console.log("Search API: Matching file:", matchingFile);

    if (!matchingFile) {
      return NextResponse.json(
        { 
          error: "Call not found", 
          prefix, 
          availableFiles: evalFiles.filter(f => f.startsWith("call_")).slice(0, 10),
          hint: "The call evaluation may not have been generated yet. Wait a few seconds after the call ends.",
        },
        { status: 404 }
      );
    }

    // Extract call_id from filename
    const callId = matchingFile.replace("_labs_eval.json", "");
    console.log("Search API: Found call ID:", callId);

    return NextResponse.json({ call_id: callId });
  } catch (error) {
    console.error("Error searching for call:", error);
    return NextResponse.json(
      { error: "Failed to search for call" },
      { status: 500 }
    );
  }
}

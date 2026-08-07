# OpsNexus Web (Frontend)

The modern frontend dashboard for the enterprise AI Agent platform.

## Overview

OpsNexus Web is a single-page application built to interface with the OpsNexus platform. It provides a comprehensive dashboard to monitor agent execution, view task LangGraphs, manage agent profiles, chat with the AI assistant, and handle system approvals and MCP systems management.

## Tech Stack

- **Framework:** React, Vite
- **Language:** TypeScript
- **Styling:** Tailwind CSS, PostCSS
- **Routing:** TanStack Router (File-based routing)
- **Data Fetching / State:** TanStack Query, Zustand
- **UI Components:** Lucide React (Icons), Recharts (Charts)

## Setup & Run

### Prerequisites

- Node.js (v18+ recommended)
- The backend `opsnexus-platform` should be running for full API functionality.

### Installation

```bash
cd code/opsnexus-web
npm install
```

### Development Server

Start the Vite development server:

```bash
npm run dev
```

### Build for Production

```bash
npm run build
```

### Linting

```bash
npm run lint
```

## Project Structure

- `src/features` - Feature-based domain logic and components (e.g., dashboard, tasks, mcp, chat).
- `src/routes` - File-based routing configuration powered by TanStack Router.
- `src/components` - Shared UI and layout components (e.g., Sidebar, Header, UI widgets).
- `src/lib` - Utility functions, API clients, and SSE (Server-Sent Events) management.
- `src/types` - TypeScript interface definitions for models and API responses.

## Features

- **Dashboard:** Overview of active tasks, system health, and execution metrics.
- **Tasks & Execution Monitoring:** Live view of agent execution graphs (LangGraph Viewer) and task states.
- **Chat Interface:** Interactive conversational UI to communicate with the orchestrator agent.
- **MCP Systems:** Management of Model Context Protocol configurations.
- **Approvals & Traces:** Inspect execution traces and handle required manual action approvals.

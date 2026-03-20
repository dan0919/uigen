# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

UIGen is an AI-powered React component generator with live preview. Users chat with Claude AI to generate React components, which are rendered in real-time using a virtual file system. No files are written to disk during generation - everything exists in memory and is transpiled on-the-fly.

## Development Commands

### Setup
```bash
npm run setup
```
Installs dependencies, generates Prisma client, and runs database migrations.

### Development Server
```bash
npm run dev
```
Starts Next.js dev server with Turbopack on http://localhost:3000. Requires `NODE_OPTIONS='--require ./node-compat.cjs'` (handled automatically by npm script).

### Testing
```bash
npm test              # Run all tests with Vitest
npm test -- path/to/test.test.tsx  # Run single test file
```
Uses Vitest with jsdom environment. Testing library includes `@testing-library/react` for component tests.

### Database
```bash
npx prisma generate           # Generate Prisma client
npx prisma migrate dev        # Create and apply migrations
npm run db:reset              # Reset database (WARNING: destructive)
```
Database: SQLite at `prisma/dev.db`. Prisma client output: `src/generated/prisma`.

### Build & Lint
```bash
npm run build    # Production build
npm run lint     # ESLint
```

## Architecture

### Virtual File System (VFS)
**Core Concept**: The entire component generation workflow revolves around a `VirtualFileSystem` class that exists only in memory. No actual files are written to disk during generation.

- **Location**: `src/lib/file-system.ts`
- **Purpose**: Stores generated React components as virtual files with path-based structure
- **Key Methods**:
  - `createFile(path, content)` - Create virtual files
  - `updateFile(path, content)` - Update file contents
  - `serialize()` / `deserializeFromNodes()` - Convert to/from JSON for database storage
- **Context**: `src/lib/contexts/file-system-context.tsx` provides React context wrapper with state management
- **Tool Integration**: AI uses `str_replace_editor` and `file_manager` tools to manipulate VFS

### AI Generation Flow
1. **User Input**: User sends message via `ChatInterface` (src/components/chat/ChatInterface.tsx)
2. **API Route**: POST to `/api/chat/route.ts` streams responses from Claude AI
3. **AI Tools**: Claude uses two main tools:
   - `str_replace_editor` (src/lib/tools/str-replace.ts): View/create/edit files via commands: `view`, `create`, `str_replace`, `insert`
   - `file_manager` (src/lib/tools/file-manager.ts): Rename/delete files
4. **VFS Update**: Tools modify the VirtualFileSystem instance
5. **Real-time Preview**: `PreviewFrame` watches VFS changes and re-renders
6. **Persistence**: On completion, VFS serialized to database (authenticated users only)

### JSX Transformation & Preview
**Location**: `src/lib/transform/jsx-transformer.ts`

The preview system transforms virtual JSX files into executable code:
- **Babel Transform**: Uses `@babel/standalone` to transpile JSX/TSX to plain JS
- **Import Map**: Creates blob URLs for each file and builds an importmap for module resolution
- **@/ Alias**: Resolves `@/` imports to root directory of VFS
- **Third-party Packages**: Auto-resolved via `https://esm.sh/` CDN
- **CSS Handling**: Extracts and injects CSS imports into `<style>` tags
- **Preview HTML**: `createPreviewHTML()` generates complete HTML document with:
  - Tailwind CDN for styling
  - Error boundary for runtime errors
  - Syntax error display for transform failures
  - Import map for module resolution

**Key Functions**:
- `transformJSX(code, filename, existingFiles)` - Transform single file
- `createImportMap(files)` - Build import map from all VFS files
- `createPreviewHTML(entryPoint, importMap, styles)` - Generate preview HTML

### Authentication
**Location**: `src/lib/auth.ts`

- JWT-based sessions using `jose` library
- Cookies: `auth-token` (httpOnly, 7 day expiration)
- Password hashing: bcrypt
- Database: User and Project models (Prisma)
- Anonymous users: Can use app without account, but work is not persisted

### State Management
**Two Main Contexts**:
1. **FileSystemContext** (`src/lib/contexts/file-system-context.tsx`):
   - Manages VirtualFileSystem instance
   - Tracks selected file for code editor
   - Handles tool calls from AI to update VFS

2. **ChatContext** (`src/lib/contexts/chat-context.tsx`):
   - Manages chat messages and AI streaming
   - Coordinates with FileSystemContext for tool calls
   - Uses Vercel AI SDK's `useChat` hook

### Database Schema
**Models** (prisma/schema.prisma):
- `User`: id, email, password (hashed)
- `Project`: id, name, userId, messages (JSON), data (JSON - serialized VFS), timestamps

Projects store:
- `messages`: Chat history as JSON array
- `data`: Serialized VirtualFileSystem state

### Key Conventions
- **Entry Point**: AI always creates `/App.jsx` as root component with default export
- **Import Alias**: Use `@/` for imports (e.g., `import Foo from '@/components/Foo'`)
- **Styling**: Tailwind CSS only, no hardcoded styles
- **No HTML Files**: App.jsx is the entry point, not index.html
- **Root Route**: VFS operates on root route `/`, no need to navigate directories

## Environment Variables
- `ANTHROPIC_API_KEY`: Optional. Without it, app runs with static mock responses
- `JWT_SECRET`: For session tokens (defaults to 'development-secret-key')

## Testing Notes
- Component tests: Use `@testing-library/react`
- Test files: `__tests__` directories or `*.test.tsx` files
- Unit tests for VFS, JSX transformer, and tools have good coverage
- Run tests before major VFS or transformation changes

## Project Structure
```
src/
├── actions/          # Server actions (create/get projects, user management)
├── app/             # Next.js App Router pages and API routes
│   └── api/chat/    # AI streaming endpoint
├── components/      # React components
│   ├── auth/        # Sign in/up forms
│   ├── chat/        # Chat interface components
│   ├── editor/      # File tree, code editor
│   └── preview/     # Preview frame for rendering generated code
├── lib/
│   ├── contexts/    # React contexts (FileSystem, Chat)
│   ├── tools/       # AI tools (str-replace, file-manager)
│   ├── transform/   # JSX transformation and import map generation
│   ├── file-system.ts   # VirtualFileSystem class
│   ├── auth.ts      # JWT session management
│   └── prompts/     # System prompts for AI
└── generated/       # Prisma client output
```

"use client";

import { useState } from "react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { FileSystemProvider } from "@/lib/contexts/file-system-context";
import { ChatProvider } from "@/lib/contexts/chat-context";
import { ChatInterface } from "@/components/chat/ChatInterface";
import { FileTree } from "@/components/editor/FileTree";
import { CodeEditor } from "@/components/editor/CodeEditor";
import { PreviewFrame } from "@/components/preview/PreviewFrame";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HeaderActions } from "@/components/HeaderActions";
import { Monitor, Tablet, Smartphone, Sun, Moon } from "lucide-react";
import { useTheme } from "@/lib/contexts/theme-context";

type DeviceMode = "desktop" | "tablet" | "mobile";

interface MainContentProps {
  user?: {
    id: string;
    email: string;
  } | null;
  project?: {
    id: string;
    name: string;
    messages: any[];
    data: any;
    createdAt: Date;
    updatedAt: Date;
  };
}

export function MainContent({ user, project }: MainContentProps) {
  const [activeView, setActiveView] = useState<"preview" | "code">("preview");
  const [deviceMode, setDeviceMode] = useState<DeviceMode>("desktop");
  const { theme, toggleTheme } = useTheme();

  return (
    <FileSystemProvider initialData={project?.data}>
      <ChatProvider projectId={project?.id} initialMessages={project?.messages}>
        <div className="h-screen w-screen overflow-hidden bg-neutral-50 dark:bg-neutral-950">
          <ResizablePanelGroup direction="horizontal" className="h-full">
            {/* Left Panel - Chat */}
            <ResizablePanel defaultSize={35} minSize={25} maxSize={50}>
              <div className="h-full flex flex-col bg-white dark:bg-neutral-900">
                {/* Chat Header */}
                <div className="h-14 flex items-center px-6 border-b border-neutral-200/60 dark:border-neutral-700/60">
                  <h1 className="text-lg font-semibold text-red-600 tracking-tight">React Component Generator</h1>
                </div>

                {/* Chat Content */}
                <div className="flex-1 overflow-hidden">
                  <ChatInterface />
                </div>
              </div>
            </ResizablePanel>

            <ResizableHandle className="w-[1px] bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors" />

            {/* Right Panel - Preview/Code */}
            <ResizablePanel defaultSize={65}>
              <div className="h-full flex flex-col bg-white dark:bg-neutral-900">
                {/* Top Bar */}
                <div className="h-14 border-b border-neutral-200/60 dark:border-neutral-700/60 px-6 flex items-center justify-between bg-neutral-50/50 dark:bg-neutral-900/50">
                  <div className="flex items-center gap-3">
                    <Tabs
                      value={activeView}
                      onValueChange={(v) =>
                        setActiveView(v as "preview" | "code")
                      }
                    >
                      <TabsList className="bg-white/60 border border-neutral-200/60 p-0.5 h-9 shadow-sm">
                        <TabsTrigger value="preview" className="data-[state=active]:bg-white data-[state=active]:text-neutral-900 data-[state=active]:shadow-sm text-neutral-600 px-4 py-1.5 text-sm font-medium transition-all">Preview</TabsTrigger>
                        <TabsTrigger value="code" className="data-[state=active]:bg-white data-[state=active]:text-neutral-900 data-[state=active]:shadow-sm text-neutral-600 px-4 py-1.5 text-sm font-medium transition-all">Code</TabsTrigger>
                      </TabsList>
                    </Tabs>
                    {activeView === "preview" && (
                      <div className="flex items-center gap-0.5 bg-white/60 dark:bg-neutral-800/60 border border-neutral-200/60 dark:border-neutral-700/60 rounded-lg p-0.5 shadow-sm h-9">
                        <button
                          onClick={() => setDeviceMode("desktop")}
                          title="Desktop"
                          className={`p-1.5 rounded-md transition-all ${deviceMode === "desktop" ? "bg-white dark:bg-neutral-700 shadow-sm text-neutral-900 dark:text-neutral-100" : "text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"}`}
                        >
                          <Monitor className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeviceMode("tablet")}
                          title="Tablet (768px)"
                          className={`p-1.5 rounded-md transition-all ${deviceMode === "tablet" ? "bg-white dark:bg-neutral-700 shadow-sm text-neutral-900 dark:text-neutral-100" : "text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"}`}
                        >
                          <Tablet className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeviceMode("mobile")}
                          title="Mobile (390px)"
                          className={`p-1.5 rounded-md transition-all ${deviceMode === "mobile" ? "bg-white dark:bg-neutral-700 shadow-sm text-neutral-900 dark:text-neutral-100" : "text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300"}`}
                        >
                          <Smartphone className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={toggleTheme}
                      title={theme === "dark" ? "ライトモードに切り替え" : "ダークモードに切り替え"}
                      className="p-2 rounded-lg text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all"
                    >
                      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    </button>
                    <HeaderActions user={user} projectId={project?.id} />
                  </div>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-hidden bg-neutral-50 dark:bg-neutral-950">
                  {activeView === "preview" ? (
                    <div className="h-full bg-[#f0f0f0] dark:bg-neutral-950 overflow-auto">
                      <PreviewFrame deviceMode={deviceMode} />
                    </div>
                  ) : (
                    <ResizablePanelGroup
                      direction="horizontal"
                      className="h-full"
                    >
                      {/* File Tree */}
                      <ResizablePanel
                        defaultSize={30}
                        minSize={20}
                        maxSize={50}
                      >
                        <div className="h-full bg-neutral-50 dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-700">
                          <FileTree />
                        </div>
                      </ResizablePanel>

                      <ResizableHandle className="w-[1px] bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 transition-colors" />

                      {/* Code Editor */}
                      <ResizablePanel defaultSize={70}>
                        <div className="h-full bg-white dark:bg-neutral-900">
                          <CodeEditor />
                        </div>
                      </ResizablePanel>
                    </ResizablePanelGroup>
                  )}
                </div>
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </ChatProvider>
    </FileSystemProvider>
  );
}

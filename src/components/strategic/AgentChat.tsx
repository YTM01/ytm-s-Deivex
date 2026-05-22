"use client";

import { useState, useRef, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Markdown from "react-markdown";
import { Send, Settings2, Download, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  getAgentConfig,
  getNextAgent,
  type StrategicAgentKey,
} from "@/lib/strategic-constants";
import { upsertConversation, createDeliverable } from "@/lib/api";
import { toast } from "sonner";
import type {
  Project,
  AgentConversation,
  ChatMessage,
  Trend,
  ProjectDeliverable,
} from "@/types";

// ─── Props ──────────────────────────────────────────────────

interface AgentChatProps {
  agentKey: StrategicAgentKey;
  projectId: string;
  project: Project;
  conversation: AgentConversation | undefined;
  setupData: Record<string, unknown>;
  selectedTrends: Trend[];
  previousReports: ProjectDeliverable[];
  onNextAgent: (reportContent: string) => void;
  onBackToSetup: () => void;
}

// ─── Deliverable detection ──────────────────────────────────

const DELIVERABLE_REGEX = /##\s*📄\s*Livrable\s*:\s*(.+?)(?:\n|$)/;

function extractDeliverable(
  text: string,
): { title: string; content: string } | null {
  const match = text.match(DELIVERABLE_REGEX);
  if (!match) return null;

  const startIndex = text.indexOf(match[0]);
  return {
    title: match[1].trim(),
    content: text.slice(startIndex),
  };
}

// ─── Component ──────────────────────────────────────────────

export function AgentChat({
  agentKey,
  projectId,
  project,
  conversation,
  setupData,
  selectedTrends,
  previousReports,
  onNextAgent,
  onBackToSetup,
}: AgentChatProps) {
  const config = getAgentConfig(agentKey);
  const nextAgentKey = getNextAgent(agentKey);
  const nextAgentConfig = nextAgentKey ? getAgentConfig(nextAgentKey) : null;
  const queryClient = useQueryClient();

  const [messages, setMessages] = useState<ChatMessage[]>(
    conversation?.messages ?? [],
  );
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isAutoStarting, setIsAutoStarting] = useState(false);
  const [autoStartFailed, setAutoStartFailed] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-start on mount (only for fresh conversations)
  useEffect(() => {
    if (messages.length === 0) {
      handleAutoStart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAutoStarting, isLoading]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
    }
  }, [input]);

  if (!config) return null;

  const color = config.color;

  // ─── Auto-start ─────────────────────────────────────────────

  async function handleAutoStart() {
    setIsAutoStarting(true);
    setAutoStartFailed(false);

    try {
      const response = await fetch("/api/strategic-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          agentType: agentKey,
          message: "",
          autoStart: true,
          setupData,
          selectedTrends: selectedTrends.map((t) => t.id),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Erreur de démarrage");
      }

      const assistantMsg: ChatMessage = {
        role: "assistant",
        content: data.response,
        timestamp: new Date().toISOString(),
        type: "message",
      };

      setMessages([assistantMsg]);
      await upsertConversation(projectId, agentKey, {
        messages: [assistantMsg],
      });
      queryClient.invalidateQueries({
        queryKey: ["conversations", projectId],
      });
    } catch (error) {
      console.error("[AutoStart] Failed:", error);
      setAutoStartFailed(true);

      // Fallback: show static welcome message
      if (config?.welcomeMessage) {
        const fallbackMsg: ChatMessage = {
          role: "assistant",
          content: config.welcomeMessage,
          timestamp: new Date().toISOString(),
          type: "message",
        };
        setMessages([fallbackMsg]);
        await upsertConversation(projectId, agentKey, {
          messages: [fallbackMsg],
        });
      }

      toast.error("Impossible de démarrer la session automatiquement");
    } finally {
      setIsAutoStarting(false);
    }
  }

  // ─── Send message ───────────────────────────────────────────

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
      type: "message",
    };

    const previousState = messages;
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/strategic-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          agentType: agentKey,
          message: text,
          setupData,
          selectedTrends: selectedTrends.map((t) => t.id),
          previousMessages: previousState
            .filter((m) => m.role !== "system")
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Erreur de communication avec l'agent");
      }

      const assistantMsg: ChatMessage = {
        role: "assistant",
        content: data.response,
        timestamp: new Date().toISOString(),
        type: "message",
      };

      const allMessages = [...updatedMessages, assistantMsg];
      setMessages(allMessages);

      // Persist to Supabase + invalidate cache
      await upsertConversation(projectId, agentKey, {
        messages: allMessages,
      });
      queryClient.invalidateQueries({
        queryKey: ["conversations", projectId],
      });

      // Detect deliverable
      const deliverable = extractDeliverable(data.response);
      if (deliverable) {
        try {
          await createDeliverable({
            project_id: projectId,
            agent_type: agentKey,
            title: deliverable.title,
            content: deliverable.content,
            type: "report",
          });
          queryClient.invalidateQueries({
            queryKey: ["deliverables", projectId],
          });
          toast.success(`Livrable enregistré : ${deliverable.title}`);
        } catch {
          console.error("Failed to save deliverable");
        }
      }
    } catch (error) {
      // Rollback: restore messages and input
      setMessages(previousState);
      setInput(text);
      const errorMsg =
        error instanceof Error ? error.message : "Erreur inconnue";
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ─── Download helpers ─────────────────────────────────────

  const triggerFormDownload = (
    endpoint: string,
    content: string,
    title: string,
  ) => {
    const form = document.createElement("form");
    form.method = "POST";
    form.action = endpoint;
    form.enctype = "application/x-www-form-urlencoded";
    form.style.display = "none";

    const contentInput = document.createElement("textarea");
    contentInput.name = "content";
    contentInput.value = content;
    form.appendChild(contentInput);

    const titleInput = document.createElement("input");
    titleInput.type = "hidden";
    titleInput.name = "title";
    titleInput.value = title;
    form.appendChild(titleInput);

    document.body.appendChild(form);
    form.submit();
    setTimeout(() => {
      if (form.parentNode) {
        document.body.removeChild(form);
      }
    }, 2000);
  };

  const downloadMarkdown = (content: string, title: string) => {
    triggerFormDownload("/api/download/markdown", content, title);
  };

  const downloadPdf = (content: string, title: string) => {
    triggerFormDownload("/api/download/pdf", content, title);
  };

  // ─── Render ───────────────────────────────────────────────

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/40 px-5 py-3">
        <div className="flex items-center gap-3">
          <div
            className="flex size-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${color}20` }}
          >
            <span
              className="text-sm font-bold"
              style={{ color }}
            >
              {config.label.charAt(0)}
            </span>
          </div>
          <div>
            <h2
              className="font-heading text-sm font-semibold"
              style={{ color }}
            >
              {config.label}
            </h2>
            <Badge variant="outline" className="text-[10px]">
              {project.name}
            </Badge>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onBackToSetup}
          className="gap-1.5 text-xs text-muted-foreground"
        >
          <Settings2 className="size-3.5" />
          Modifier le setup
        </Button>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.map((msg, i) => {
          const isUser = msg.role === "user";
          const deliverable =
            msg.role === "assistant" ? extractDeliverable(msg.content) : null;

          return (
            <div key={i}>
              <div
                className={cn(
                  "max-w-[85%] rounded-xl px-4 py-3",
                  isUser
                    ? "ml-auto bg-muted text-sm"
                    : "mr-auto border bg-card/80 text-sm",
                )}
                style={
                  !isUser
                    ? { borderLeftColor: color, borderLeftWidth: 3 }
                    : undefined
                }
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <div className="prose prose-sm prose-invert max-w-none">
                    <Markdown>{msg.content}</Markdown>
                  </div>
                )}
              </div>

              {/* Report actions */}
              {deliverable && (
                <div className="ml-0 mt-2 flex max-w-[85%] flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={() =>
                      downloadMarkdown(deliverable.content, deliverable.title)
                    }
                  >
                    <Download className="size-3" />
                    Markdown
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={() =>
                      downloadPdf(deliverable.content, deliverable.title)
                    }
                  >
                    <Download className="size-3" />
                    PDF
                  </Button>
                  {nextAgentConfig && (
                    <Button
                      size="sm"
                      className="gap-1.5 text-xs text-white"
                      style={{ backgroundColor: nextAgentConfig.color }}
                      onClick={() => onNextAgent(deliverable.content)}
                    >
                      <ArrowRight className="size-3" />
                      {nextAgentConfig.label}
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Loading indicator */}
        {(isLoading || isAutoStarting) && (
          <div
            className="mr-auto max-w-[85%] rounded-xl border bg-card/80 px-4 py-3"
            style={{ borderLeftColor: color, borderLeftWidth: 3 }}
          >
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" style={{ color }} />
              <span className="animate-pulse">
                {isAutoStarting
                  ? "L\u2019agent prépare votre session..."
                  : "L\u2019agent réfléchit..."}
              </span>
            </div>
          </div>
        )}

        {autoStartFailed && (
          <div className="flex justify-center py-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleAutoStart}
              className="gap-1.5 text-xs"
            >
              Réessayer le démarrage automatique
            </Button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-border/40 p-4">
        <div className="flex items-end gap-3">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Écrivez votre message..."
            disabled={isLoading || isAutoStarting}
            className="min-h-10 resize-none border-border/50"
            rows={1}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoading || isAutoStarting}
            className="shrink-0 text-white"
            style={{ backgroundColor: color }}
            size="icon"
          >
            <Send className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import { DoubtDrawer, type CurrentQuestion } from "@/components/student/doubt-drawer";
import { PracticeCard } from "@/components/student/practice-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Learn / Practice tabs. `learn` is server-rendered content passed through;
 * Practice can send the student back to Learn when a review is recommended.
 */
export function SessionWorkspace({ sessionId, learn }: { sessionId: string; learn: ReactNode }) {
  const [tab, setTab] = useState<"learn" | "practice">("learn");
  const [currentQuestion, setCurrentQuestion] = useState<CurrentQuestion>(null);

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v === "practice" ? "practice" : "learn")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="learn">Learn</TabsTrigger>
          <TabsTrigger value="practice">Practice</TabsTrigger>
        </TabsList>
        <DoubtDrawer sessionId={sessionId} currentQuestion={currentQuestion} />
      </div>
      <TabsContent value="learn" className="pt-2">{learn}</TabsContent>
      {/* keepMounted preserves the quiz state when switching to Learn and back */}
      <TabsContent value="practice" className="pt-2" keepMounted>
        <PracticeCard sessionId={sessionId} onReview={() => setTab("learn")} onQuestionChange={setCurrentQuestion} />
      </TabsContent>
    </Tabs>
  );
}

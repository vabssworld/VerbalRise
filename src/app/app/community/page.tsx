"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  HeartHandshake,
  Info,
  MapPin,
  MessageSquare,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import {
  COMMUNITY_PROMPTS,
  SAMPLE_COHORT_LEADERBOARD,
  SAMPLE_PEER_GROUPS,
} from "@/data/community";
import { calculateProgressInsights } from "@/lib/progress/insights";
import { cn, formatShortDate } from "@/lib/utils";
import { ReactionType } from "@/types/verbalrise";

export default function CommunityPage() {
  const {
    activeWorkspace,
    toggleGroup,
    toggleChallenge,
    submitCommunityPost,
    reactToPost,
  } = useApp();

  const [selectedPromptId, setSelectedPromptId] = React.useState(
    COMMUNITY_PROMPTS[0].id
  );
  const [postFilter, setPostFilter] = React.useState<"all" | "selected">("all");
  const [responseText, setResponseText] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  if (!activeWorkspace) return null;

  const insights = calculateProgressInsights(activeWorkspace);
  const selectedPrompt =
    COMMUNITY_PROMPTS.find((p) => p.id === selectedPromptId) ??
    COMMUNITY_PROMPTS[0];

  const userPostsCount = activeWorkspace.communityPosts.filter(
    (p) => p.isCurrentUser
  ).length;
  const userPoints = insights.totalXp + userPostsCount * 25;
  const shareNameInCohort = activeWorkspace.preferences.shareProgressInSampleGroup;
  const displayLeaderboardName = shareNameInCohort
    ? `${activeWorkspace.profile.name.replace(" (Sample Profile)", "")} (You)`
    : "Anonymous Learner (You)";

  const visiblePosts =
    postFilter === "selected"
      ? activeWorkspace.communityPosts.filter((p) => p.promptId === selectedPrompt.id)
      : activeWorkspace.communityPosts;

  const leaderboard = [
    ...SAMPLE_COHORT_LEADERBOARD.map((entry) => ({
      ...entry,
      isCurrentUser: false,
    })),
    {
      id: activeWorkspace.profile.id,
      name: displayLeaderboardName,
      city: activeWorkspace.profile.city,
      points: userPoints,
      streak: insights.streakDays,
      isCurrentUser: true,
    },
  ].sort((a, b) => b.points - a.points);

  async function handleSubmitPost(e: React.FormEvent) {
    e.preventDefault();
    const res = await submitCommunityPost({
      promptId: selectedPrompt.id,
      groupId: selectedPrompt.groupId,
      content: responseText,
    });
    if (!res.ok) {
      setFormError(res.error ?? "Please enter a clearer response.");
      return;
    }
    setFormError(null);
    setResponseText("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="teal">Peer Practice & Challenges</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
            Practise alongside supportive peer cohorts
          </h1>
          <p className="text-sm text-[#4B5A70]">
            Structured weekly speaking and discussion prompts focused on constructive clarity — not endless social feeds.
          </p>
        </div>

        <Link href="/app/events">
          <Button variant="outline">
            <MapPin className="h-4 w-4 text-[#E46036]" />
            Discover City Meetups
          </Button>
        </Link>
      </div>

      {/* Honest Sample Cohort Disclaimer */}
      <div className="rounded-2xl border border-[#C6E2E6] bg-[#EAF4F5] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#145460]">
        <Info className="h-5 w-5 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Local Sample Cohort Demonstration: </span>
          Peer members labelled <span className="font-semibold">(Sample Member)</span> are demonstration profiles illustrating how group prompts and feedback reactions work. Your own entries are labelled <span className="font-semibold">(You)</span> and stored locally.
        </div>
      </div>

      {/* Participation Snapshot */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-[#69778B]">Peer Groups Joined</p>
              <p className="font-mono-num text-xl font-bold text-[#122138]">
                {activeWorkspace.joinedGroupIds.length} / {SAMPLE_PEER_GROUPS.length}
              </p>
            </div>
            <Users className="h-5 w-5 text-[#1C6E7D]" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-[#69778B]">Active Challenges</p>
              <p className="font-mono-num text-xl font-bold text-[#122138]">
                {activeWorkspace.joinedChallengeIds.length} / {COMMUNITY_PROMPTS.length}
              </p>
            </div>
            <Sparkles className="h-5 w-5 text-[#E46036]" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-[#69778B]">Your Responses Posted</p>
              <p className="font-mono-num text-xl font-bold text-[#122138]">
                {userPostsCount}
              </p>
            </div>
            <MessageSquare className="h-5 w-5 text-[#267355]" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Weekly Challenges & Practice Submission */}
        <div className="lg:col-span-8 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Weekly & Speaking Challenges</CardTitle>
              <CardDescription>
                Pick a prompt, join the challenge, and draft your response for peer reaction.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {COMMUNITY_PROMPTS.map((prompt) => {
                  const selected = prompt.id === selectedPromptId;
                  const joined = activeWorkspace.joinedChallengeIds.includes(prompt.id);
                  return (
                    <button
                      key={prompt.id}
                      type="button"
                      aria-pressed={selected}
                      className={cn(
                        "rounded-xl border p-3.5 space-y-2 cursor-pointer transition-colors text-left w-full",
                        selected
                          ? "border-[#122138] bg-[#FAF8F4]"
                          : "border-[#E6E0D4] bg-white hover:bg-[#FAF8F4]"
                      )}
                      onClick={() => setSelectedPromptId(prompt.id)}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <Badge variant="coral">{prompt.cadenceLabel}</Badge>
                        {joined ? (
                          <CheckCircle2 className="h-4 w-4 text-[#267355]" />
                        ) : null}
                      </div>
                      <p className="text-xs font-semibold text-[#122138]">
                        {prompt.title}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#1C6E7D]">
                      {selectedPrompt.skillFocus}
                    </p>
                    <h3 className="font-display text-base font-bold text-[#122138]">
                      {selectedPrompt.title}
                    </h3>
                  </div>
                  <Button
                    variant={
                      activeWorkspace.joinedChallengeIds.includes(selectedPrompt.id)
                        ? "teal"
                        : "outline"
                    }
                    size="sm"
                    onClick={() => toggleChallenge(selectedPrompt.id)}
                  >
                    {activeWorkspace.joinedChallengeIds.includes(selectedPrompt.id)
                      ? "Joined Challenge"
                      : "Join Challenge"}
                  </Button>
                </div>
                <p className="text-sm text-[#4B5A70]">{selectedPrompt.prompt}</p>

                <form onSubmit={handleSubmitPost} className="space-y-2.5 pt-2">
                  <label
                    htmlFor="community-draft"
                    className="block text-xs font-semibold text-[#122138]"
                  >
                    Submit Your Practice Response
                  </label>
                  <Textarea
                    id="community-draft"
                    value={responseText}
                    onChange={(e) => setResponseText(e.target.value)}
                    placeholder="Write your concise 2–4 sentence response to this prompt..."
                    className="min-h-[90px] bg-white"
                  />
                  {formError ? (
                    <p role="alert" className="text-xs text-[#C23B3B]">
                      {formError}
                    </p>
                  ) : null}
                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" size="sm">
                      Post Response (+25 pts)
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </form>
              </div>
            </CardContent>
          </Card>

          {/* Prompt Responses & Constructive Reactions */}
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <CardTitle className="text-base">
                Cohort Practice Responses (Sample + Yours)
              </CardTitle>
              <div className="inline-flex rounded-xl border border-[#E6E0D4] bg-[#F3EFE7] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setPostFilter("all")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 font-medium cursor-pointer",
                    postFilter === "all"
                      ? "bg-white text-[#122138] shadow-xs"
                      : "text-[#4B5A70]"
                  )}
                >
                  All Prompts
                </button>
                <button
                  type="button"
                  onClick={() => setPostFilter("selected")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 font-medium cursor-pointer",
                    postFilter === "selected"
                      ? "bg-white text-[#122138] shadow-xs"
                      : "text-[#4B5A70]"
                  )}
                >
                  Selected Prompt
                </button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {visiblePosts.length === 0 ? (
                <p className="text-sm text-[#4B5A70] py-4 text-center">
                  No responses yet for this prompt — share the first practice reply above.
                </p>
              ) : (
                visiblePosts.map((post) => {
                  const postPrompt = COMMUNITY_PROMPTS.find(
                    (p) => p.id === post.promptId
                  );
                  const reactionMeta: Array<{ key: ReactionType; label: string }> = [
                    { key: "helpful", label: "Helpful" },
                    { key: "clearStructure", label: "Clear structure" },
                    { key: "relatable", label: "Relatable" },
                  ];

                  return (
                    <div
                      key={post.id}
                      className={cn(
                        "rounded-2xl border p-4 space-y-3",
                        post.isCurrentUser
                          ? "border-[#1C6E7D]/40 bg-[#EAF4F5]/40"
                          : "border-[#E6E0D4] bg-[#FAF8F4]"
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#122138]">
                            {post.isCurrentUser && !shareNameInCohort
                              ? "Anonymous Learner (You)"
                              : post.authorName}
                          </span>
                          <Badge variant={post.isCurrentUser ? "teal" : "neutral"}>
                            {post.isCurrentUser ? "Your Entry" : "Sample Cohort"}
                          </Badge>
                          {postPrompt ? (
                            <Badge variant="outline">{postPrompt.cadenceLabel}</Badge>
                          ) : null}
                        </div>
                        <span className="text-xs text-[#69778B]">
                          {post.authorTag} • {formatShortDate(post.createdAt)}
                        </span>
                      </div>

                    <p className="text-sm text-[#122138] leading-relaxed">
                      {post.content}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      {reactionMeta.map((r) => {
                        const active = post.userReacted.includes(r.key);
                        return (
                          <button
                            key={r.key}
                            type="button"
                            onClick={() => reactToPost(post.id, r.key)}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                              active
                                ? "border-[#1C6E7D] bg-[#EAF4F5] text-[#145460]"
                                : "border-[#D3CAB9] bg-white text-[#4B5A70] hover:bg-[#F3EFE7]"
                            )}
                          >
                            <HeartHandshake className="h-3.5 w-3.5" />
                            <span>{r.label}</span>
                            <span className="font-mono-num font-semibold">
                              {post.reactions[r.key]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Peer Practice Groups & Sample Leaderboard */}
        <div className="lg:col-span-4 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sample Peer Practice Groups</CardTitle>
              <CardDescription>
                Join cohorts aligned with your weekly communication focus.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {SAMPLE_PEER_GROUPS.map((group) => {
                const joined = activeWorkspace.joinedGroupIds.includes(group.id);
                return (
                  <div
                    key={group.id}
                    className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[#122138]">
                        {group.name}
                      </p>
                      <Badge variant="neutral">Sample</Badge>
                    </div>
                    <p className="text-xs text-[#4B5A70]">{group.description}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-[#69778B]">
                        {group.sampleMemberCount + (joined ? 1 : 0)} members • {group.cadence}
                      </span>
                      <Button
                        variant={joined ? "teal" : "outline"}
                        size="sm"
                        onClick={() => toggleGroup(group.id)}
                      >
                        {joined ? "Joined" : "Join Group"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#E46036]" />
                <CardTitle className="text-base">Sample Cohort Leaderboard</CardTitle>
              </div>
              <CardDescription>
                Demo points combine verified missions, practices, and prompt posts.{" "}
                <Link href="/app/settings" className="text-[#1C6E7D] underline">
                  {shareNameInCohort
                    ? "Displaying first name"
                    : "Privacy: showing anonymously"}
                </Link>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {leaderboard.map((row, index) => (
                <div
                  key={row.id}
                  className={cn(
                    "flex items-center justify-between rounded-xl border p-3 text-xs",
                    row.isCurrentUser
                      ? "border-[#1C6E7D] bg-[#EAF4F5]"
                      : "border-[#E6E0D4] bg-[#FAF8F4]"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono-num font-bold text-[#69778B] w-4">
                      #{index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#122138] truncate">
                        {row.name}
                      </p>
                      <p className="text-[11px] text-[#4B5A70]">
                        {row.city} • {row.streak}d streak
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num font-bold text-[#1C6E7D] shrink-0">
                    {row.points} pts
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-[#122138] text-white border-transparent">
            <CardContent className="p-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#C6E2E6]">
                Take It Offline
              </p>
              <h3 className="font-display text-lg font-bold">
                Vote for a speaking circle in {activeWorkspace.profile.city}
              </h3>
              <p className="text-xs text-[#D3CAB9]">
                Help validate local demand for low-pressure weekend speaking circles and meetups.
              </p>
              <Link href="/app/events" className="block pt-1">
                <Button variant="primary" size="sm" className="w-full">
                  Open City Meetups
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

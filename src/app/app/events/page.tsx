"use client";

import * as React from "react";
import { CheckCircle2, Info, MapPin, Plus, ThumbsUp, Users } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { MEETUP_CATEGORIES, MEETUP_CITIES } from "@/data/meetups";
import { getAllMeetupsForWorkspace } from "@/lib/services/data-service";
import { cn } from "@/lib/utils";
import { MeetupCategory } from "@/types/verbalrise";

export default function CityMeetupsPage() {
  const { activeWorkspace, voteMeetup, proposeMeetup } = useApp();

  const [selectedCity, setSelectedCity] = React.useState<string>("Bengaluru");
  const [selectedCategory, setSelectedCategory] = React.useState<"All" | MeetupCategory>(
    "All"
  );
  const [modalOpen, setModalOpen] = React.useState(false);

  // Proposal form state
  const [propCity, setPropCity] = React.useState("Bengaluru");
  const [propLocality, setPropLocality] = React.useState("");
  const [propCategory, setPropCategory] = React.useState<MeetupCategory>(
    "Confidence meetups"
  );
  const [propTitle, setPropTitle] = React.useState("");
  const [propDescription, setPropDescription] = React.useState("");
  const [propDates, setPropDates] = React.useState("Upcoming Weekend Morning");
  const [propThreshold, setPropThreshold] = React.useState("25");
  const [propError, setPropError] = React.useState<string | null>(null);

  if (!activeWorkspace) return null;

  const allMeetups = getAllMeetupsForWorkspace(activeWorkspace);
  const filteredMeetups = allMeetups.filter((m) => {
    if (selectedCity !== "All" && m.city !== selectedCity) return false;
    if (selectedCategory !== "All" && m.category !== selectedCategory) return false;
    return true;
  });

  function handleProposeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (propTitle.trim().length < 5) {
      setPropError("Give your meetup proposal a clear title (at least 5 characters).");
      return;
    }
    if (propLocality.trim().length < 2) {
      setPropError("Specify a locality or campus neighbourhood.");
      return;
    }
    if (propDescription.trim().length < 15) {
      setPropError("Describe what participants will practise (at least 15 characters).");
      return;
    }

    const res = proposeMeetup({
      city: propCity,
      locality: propLocality,
      category: propCategory,
      title: propTitle,
      description: propDescription,
      preferredDateRange: propDates,
      threshold: Number(propThreshold) || 25,
    });

    if (!res.ok) {
      setPropError(res.error ?? "Could not add proposal.");
      return;
    }

    setSelectedCity(propCity);
    setSelectedCategory("All");
    setPropLocality("");
    setPropTitle("");
    setPropDescription("");
    setPropError(null);
    setModalOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="coral">City Meetups & Demand Voting</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
            Discover & vote for local practice meetups
          </h1>
          <p className="text-sm text-[#4B5A70]">
            Starting with Bengaluru and expanding across Indian cities. Vote on activities you would genuinely attend or propose one for your neighbourhood.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            setPropCity(selectedCity === "All" ? "Bengaluru" : selectedCity);
            setPropError(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Suggest a Meetup Idea
        </Button>
      </div>

      {/* Honest Demand Validation Notice */}
      <div className="rounded-2xl border border-[#F3DCBA] bg-[#FDF5E9] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#9A5810]">
        <Info className="h-5 w-5 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Demand Validation Notice: </span>
          Reaching a vote threshold signals strong learner interest to plan a local session — it is not a confirmed event or locked venue booking yet. Sample meetup cards are marked as demonstrations, and votes persist locally per profile without duplicate voting.
        </div>
      </div>

      {/* City & Category Filters */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#122138] mr-1">City:</span>
            {["Bengaluru", ...MEETUP_CITIES.filter((c) => c !== "Bengaluru"), "All"].map(
              (city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setSelectedCity(city)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    selectedCity === city
                      ? "border-[#122138] bg-[#122138] text-white"
                      : "border-[#D3CAB9] bg-white text-[#4B5A70] hover:bg-[#F3EFE7]"
                  )}
                >
                  {city === "All" ? "All Cities" : city}
                </button>
              )
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E6E0D4]">
            <div>
              <label
                htmlFor="meetup-cat-filter"
                className="block text-xs font-semibold text-[#122138] mb-1"
              >
                Activity Category
              </label>
              <Select
                id="meetup-cat-filter"
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(e.target.value as "All" | MeetupCategory)
                }
              >
                <option value="All">All Categories</option>
                {MEETUP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-end text-xs text-[#4B5A70]">
              Showing <strong className="mx-1 text-[#122138]">{filteredMeetups.length}</strong>{" "}
              proposed meetup(s) • You have voted for{" "}
              <strong className="mx-1 text-[#1C6E7D]">
                {activeWorkspace.votedMeetupIds.length}
              </strong>
              .
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Meetup Cards */}
      {filteredMeetups.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-3">
            <p className="text-base font-semibold text-[#122138]">
              No proposed meetups match this filter yet
            </p>
            <p className="text-sm text-[#4B5A70]">
              Suggest a new meetup idea for {selectedCity === "All" ? "your city" : selectedCity} or switch filters.
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setPropCity(selectedCity === "All" ? "Bengaluru" : selectedCity);
                setPropError(null);
                setModalOpen(true);
              }}
            >
              Suggest Meetup in {selectedCity === "All" ? "Bengaluru" : selectedCity}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredMeetups.map((meetup) => {
            const hasVoted = activeWorkspace.votedMeetupIds.includes(meetup.id);
            const currentVotes = meetup.baseSampleVotes + (hasVoted ? 1 : 0);
            const reached = currentVotes >= meetup.threshold;

            return (
              <Card
                key={meetup.id}
                className={cn(
                  "flex flex-col justify-between",
                  reached && "border-[#267355] ring-1 ring-[#267355]/20"
                )}
              >
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="teal">{meetup.category}</Badge>
                      {meetup.isSampleDemo ? (
                        <Badge variant="neutral">Demo Proposal</Badge>
                      ) : (
                        <Badge variant="coral">Your Proposal</Badge>
                      )}
                    </div>
                    {reached ? (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3" />
                        Threshold Reached (Interest Validated)
                      </Badge>
                    ) : (
                      <Badge variant="outline">Gathering Interest</Badge>
                    )}
                  </div>

                  <CardTitle className="mt-3">{meetup.title}</CardTitle>
                  <CardDescription className="flex items-center gap-1.5 text-xs">
                    <MapPin className="h-3.5 w-3.5 text-[#E46036]" />
                    <span>
                      {meetup.city} • {meetup.locality} • {meetup.preferredDateRange}
                    </span>
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <p className="text-sm text-[#4B5A70] leading-relaxed">
                    {meetup.description}
                  </p>

                  <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#122138]">
                        <Users className="h-3.5 w-3.5 text-[#1C6E7D]" />
                        Target: {meetup.threshold} interested participants
                      </span>
                      <span className="font-mono-num font-bold text-[#122138]">
                        {currentVotes} / {meetup.threshold} votes
                      </span>
                    </div>
                    <Progress
                      value={currentVotes}
                      max={meetup.threshold}
                      tone={reached ? "success" : "coral"}
                      label={`${meetup.title} interest votes`}
                    />
                    {reached ? (
                      <p className="text-[11px] font-medium text-[#1E5C44]">
                        Interest threshold met — ready to review venue & facilitator scheduling (not yet a confirmed booking).
                      </p>
                    ) : (
                      <p className="text-[11px] text-[#69778B]">
                        {meetup.threshold - currentVotes} more{" "}
                        {meetup.threshold - currentVotes === 1 ? "vote" : "votes"} needed to reach threshold.
                      </p>
                    )}
                  </div>

                  <Button
                    variant={hasVoted ? "outline" : "primary"}
                    className="w-full"
                    onClick={() => voteMeetup(meetup.id)}
                  >
                    <ThumbsUp className="h-4 w-4" />
                    {hasVoted ? "Remove My Vote" : "Vote to Attend"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Suggest New Meetup Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <form onSubmit={handleProposeSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Suggest a Local Meetup Idea</DialogTitle>
              <DialogDescription>
                Proposals are saved locally and automatically include your first vote so others can gauge demand.
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prop-city"
                  className="block text-xs font-semibold text-[#122138] mb-1"
                >
                  City
                </label>
                <Select
                  id="prop-city"
                  value={propCity}
                  onChange={(e) => setPropCity(e.target.value)}
                >
                  {MEETUP_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label
                  htmlFor="prop-locality"
                  className="block text-xs font-semibold text-[#122138] mb-1"
                >
                  Locality / Campus Area *
                </label>
                <Input
                  id="prop-locality"
                  value={propLocality}
                  onChange={(e) => setPropLocality(e.target.value)}
                  placeholder="e.g., Jayanagar, Whitefield"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prop-cat"
                  className="block text-xs font-semibold text-[#122138] mb-1"
                >
                  Activity Type
                </label>
                <Select
                  id="prop-cat"
                  value={propCategory}
                  onChange={(e) => setPropCategory(e.target.value as MeetupCategory)}
                >
                  {MEETUP_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label
                  htmlFor="prop-threshold"
                  className="block text-xs font-semibold text-[#122138] mb-1"
                >
                  Target Vote Threshold
                </label>
                <Select
                  id="prop-threshold"
                  value={propThreshold}
                  onChange={(e) => setPropThreshold(e.target.value)}
                >
                  <option value="15">15 participants</option>
                  <option value="20">20 participants</option>
                  <option value="25">25 participants</option>
                  <option value="35">35 participants</option>
                </Select>
              </div>
            </div>

            <div>
              <label
                htmlFor="prop-title"
                className="block text-xs font-semibold text-[#122138] mb-1"
              >
                Meetup Title *
              </label>
              <Input
                id="prop-title"
                value={propTitle}
                onChange={(e) => setPropTitle(e.target.value)}
                placeholder="e.g., South Bengaluru Sunday Speaking Circle"
              />
            </div>

            <div>
              <label
                htmlFor="prop-dates"
                className="block text-xs font-semibold text-[#122138] mb-1"
              >
                Preferred Date Range
              </label>
              <Input
                id="prop-dates"
                value={propDates}
                onChange={(e) => setPropDates(e.target.value)}
                placeholder="e.g., Jan 24–26 (Morning)"
              />
            </div>

            <div>
              <label
                htmlFor="prop-desc"
                className="block text-xs font-semibold text-[#122138] mb-1"
              >
                What participants will practise *
              </label>
              <Textarea
                id="prop-desc"
                value={propDescription}
                onChange={(e) => setPropDescription(e.target.value)}
                placeholder="Describe the format (e.g., 60-second intros + structured Q&A rounds)..."
              />
            </div>

            {propError ? (
              <p role="alert" className="text-xs font-medium text-[#C23B3B]">
                {propError}
              </p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Publish Proposal & Vote
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

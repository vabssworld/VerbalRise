export type GoalOptionId =
  | "public-speaking"
  | "interview-prep"
  | "class-meetings"
  | "everyday-conversation"
  | "assertiveness"
  | "difficult-conversations"
  | "networking"
  | "leadership"
  | "clear-ideas"
  | "reducing-nervousness";

export type StruggleOptionId =
  | "starting-conversations"
  | "speaking-groups"
  | "unexpected-questions"
  | "organising-thoughts"
  | "expressing-disagreement"
  | "unfamiliar-people"
  | "handling-pressure"
  | "explaining-complex";

export type RoleStatus = "student" | "graduate" | "professional";
export type CommitmentDuration = 7 | 10 | 30;
export type LearningStyle =
  | "structured-drills"
  | "real-world-challenges"
  | "peer-discussion"
  | "mixed";

export type PracticeCategory =
  | "Interviews"
  | "Public Speaking"
  | "Everyday Conversations"
  | "Classroom and Group Discussions"
  | "Assertiveness"
  | "Leadership"
  | "Networking"
  | "Negotiation and Conflict Resolution"
  | "Spontaneous Questions";

export type DifficultyLevel = "Beginner" | "Intermediate" | "Advanced";

export type SkillDimension =
  | "Clarity"
  | "Response Structure"
  | "Listening and Questioning"
  | "Assertiveness"
  | "Spontaneous Communication"
  | "Presentation Practice";

export interface UserProfile {
  id: string;
  name: string;
  ageRange: string;
  roleStatus: RoleStatus;
  city: string;
  fieldOrOccupation?: string;
  createdAt: string;
  isSampleDemo: boolean;
}

export interface OnboardingAnswers {
  name: string;
  ageRange: string;
  roleStatus: RoleStatus;
  city: string;
  fieldOrOccupation?: string;
  goals: GoalOptionId[];
  struggles: StruggleOptionId[];
  confidenceBaseline: number;
  practiceFrequency: "rarely" | "occasionally" | "weekly" | "almost-daily";
  dailyMinutes: 10 | 15 | 25 | 40;
  learningStyle: LearningStyle;
  commitmentDuration: CommitmentDuration;
  completedAt: string;
}

export interface PlanDayItem {
  dayNumber: number;
  title: string;
  focusSkill: SkillDimension;
  recommendedScenarioId: string;
  recommendedMissionId: string;
  estimatedMinutes: number;
  guidanceNote: string;
}

export interface GrowthPlan {
  id: string;
  generatedAt: string;
  durationDays: CommitmentDuration;
  headline: string;
  focusSummary: string;
  primaryGoals: GoalOptionId[];
  primaryStruggles: StruggleOptionId[];
  targetCategories: PracticeCategory[];
  dailyMinutes: number;
  days: PlanDayItem[];
  starterMissionIds: string[];
  recommendedWorkshopIds: string[];
  recommendedCity: string;
}

export interface ScenarioPromptStage {
  stage: number;
  label: string;
  partnerMessage: string;
  expectedElements: string[];
}

export interface PracticeScenario {
  id: string;
  title: string;
  category: PracticeCategory;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  skillFocus: SkillDimension;
  context: string;
  userRole: string;
  otherRole: string;
  otherPersonName: string;
  learningObjective: string;
  openingLine: string;
  targetKeywords: string[];
  coachingTips: string[];
  strongExampleSummary: string;
  stages: ScenarioPromptStage[];
}

export interface PracticeTurn {
  id: string;
  speaker: "partner" | "user";
  text: string;
  timestamp: string;
  inputMethod: "text" | "voice-transcript";
}

export interface CoachingDimensionScore {
  key: "clarity" | "structure" | "relevance" | "specificity";
  label: string;
  score: number;
  note: string;
}

export interface TextSignals {
  wordCount: number;
  sentenceCount: number;
  fillerCount: number;
  vagueCount: number;
  hasExample: boolean;
  hasStructureMarker: boolean;
  addressesPrompt: boolean;
  asksClarifyingQuestion: boolean;
}

export interface CoachingFeedback {
  mode: "demo-rule-engine" | "ai-provider";
  providerLabel: string;
  generatedAt: string;
  strengths: string[];
  weaknesses: string[];
  dimensions: CoachingDimensionScore[];
  improvementPointers: string[];
  strongerExample: string;
  nextAction: string;
  signals: TextSignals;
}

export interface PracticeSessionRecord {
  id: string;
  scenarioId: string;
  scenarioTitle: string;
  category: PracticeCategory;
  difficulty: DifficultyLevel;
  skillFocus: SkillDimension;
  startedAt: string;
  completedAt?: string;
  durationMinutes: number;
  turns: PracticeTurn[];
  status: "in-progress" | "completed";
  feedback?: CoachingFeedback;
}

export interface GrowthMission {
  id: string;
  title: string;
  objective: string;
  skillFocus: SkillDimension;
  alignedGoals: GoalOptionId[];
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  xpReward: number;
  instructions: string[];
  completionCriteria: string[];
  reflectionQuestion: string;
  cadence: "daily-pool" | "weekly-pool" | "core";
}

export interface MissionCompletionRecord {
  id: string;
  missionId: string;
  missionTitle: string;
  skillFocus: SkillDimension;
  xpEarned: number;
  reflection: string;
  criteriaChecked: string[];
  completedAt: string;
}

export interface PeerPracticeGroup {
  id: string;
  name: string;
  focusArea: string;
  cadence: string;
  sampleMemberCount: number;
  description: string;
  isSampleDemo: true;
}

export interface CommunityPrompt {
  id: string;
  groupId: string;
  title: string;
  prompt: string;
  skillFocus: SkillDimension;
  cadenceLabel: string;
}

export type ReactionType = "helpful" | "clearStructure" | "relatable";

export interface CommunityPost {
  id: string;
  promptId: string;
  groupId: string;
  authorName: string;
  authorTag: string;
  isCurrentUser: boolean;
  isSampleMember: boolean;
  content: string;
  createdAt: string;
  reactions: Record<ReactionType, number>;
  userReacted: ReactionType[];
}

export type MeetupCategory =
  | "Confidence meetups"
  | "Speaking circles"
  | "Spontaneous speaking challenges"
  | "Group discussions"
  | "Networking meetups"
  | "Leadership activities"
  | "Communication workshops";

export interface MeetupProposal {
  id: string;
  city: string;
  locality: string;
  category: MeetupCategory;
  title: string;
  description: string;
  preferredDateRange: string;
  baseSampleVotes: number;
  threshold: number;
  isSampleDemo: boolean;
  createdByUser?: boolean;
  createdAt: string;
}

export interface WorkshopSession {
  id: string;
  dateLabel: string;
  timeLabel: string;
  venueOrLink: string;
  totalSeats: number;
  sampleBookedSeats: number;
}

export interface WorkshopItem {
  id: string;
  title: string;
  description: string;
  skillFocus: SkillDimension;
  facilitatorLabel: string;
  durationLabel: string;
  format: "In-person" | "Live Online" | "Hybrid";
  city: string;
  priceINR: number;
  vrEnabledPilotNote?: string;
  sessions: WorkshopSession[];
}

export interface WorkshopBooking {
  id: string;
  workshopId: string;
  workshopTitle: string;
  sessionId: string;
  sessionLabel: string;
  format: string;
  venueOrLink: string;
  priceINR: number;
  bookedAt: string;
  status: "confirmed-demo" | "cancelled";
  simulatedMode: true;
}

export interface PricingPlan {
  id: "free" | "pass-7" | "pass-10" | "pass-30";
  name: string;
  tier: "Free" | "Premium";
  durationLabel: string;
  priceINR: number;
  summary: string;
  features: string[];
  highlighted?: boolean;
}

export interface MembershipSelection {
  planId: PricingPlan["id"];
  planName: string;
  priceINR: number;
  durationLabel: string;
  selectedAt: string;
  simulatedDemo: true;
}

export interface CollegeEnquiry {
  id: string;
  institutionName: string;
  contactPerson: string;
  workEmail: string;
  studentCount: string;
  city: string;
  programmeInterest: string;
  message: string;
  submittedAt: string;
  status: "saved-locally";
}

export interface UserPreferences {
  dailyReminderEnabled: boolean;
  weeklyDigestEnabled: boolean;
  communityUpdatesEnabled: boolean;
  shareProgressInSampleGroup: boolean;
  dailyMinutesTarget: number;
}

export interface WorkspaceUserData {
  profile: UserProfile;
  onboarding: OnboardingAnswers | null;
  growthPlan: GrowthPlan | null;
  practiceSessions: PracticeSessionRecord[];
  completedMissions: MissionCompletionRecord[];
  joinedGroupIds: string[];
  joinedChallengeIds: string[];
  communityPosts: CommunityPost[];
  votedMeetupIds: string[];
  customMeetups: MeetupProposal[];
  workshopBookings: WorkshopBooking[];
  membership: MembershipSelection | null;
  preferences: UserPreferences;
}

export interface VerbalRiseStore {
  version: 1;
  activeProfileId: string | null;
  profiles: Record<string, WorkspaceUserData>;
  collegeEnquiries: CollegeEnquiry[];
}

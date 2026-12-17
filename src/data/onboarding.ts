import {
  CommitmentDuration,
  GoalOptionId,
  LearningStyle,
  PracticeCategory,
  RoleStatus,
  StruggleOptionId,
} from "@/types/verbalrise";

export const GOAL_OPTIONS: Array<{
  id: GoalOptionId;
  label: string;
  description: string;
  categories: PracticeCategory[];
}> = [
  {
    id: "public-speaking",
    label: "Public speaking",
    description: "Hold an audience without rushing or losing your thread.",
    categories: ["Public Speaking", "Spontaneous Questions"],
  },
  {
    id: "interview-prep",
    label: "Interview preparation",
    description: "Answer behavioural and technical follow-ups clearly under pressure.",
    categories: ["Interviews", "Spontaneous Questions"],
  },
  {
    id: "class-meetings",
    label: "Speaking up in class or meetings",
    description: "Contribute early and concisely before the moment passes.",
    categories: ["Classroom and Group Discussions", "Spontaneous Questions"],
  },
  {
    id: "everyday-conversation",
    label: "Everyday conversation",
    description: "Start and sustain natural conversations without awkwardness.",
    categories: ["Everyday Conversations", "Networking"],
  },
  {
    id: "assertiveness",
    label: "Assertiveness",
    description: "Set boundaries and voice preferences respectfully.",
    categories: ["Assertiveness", "Negotiation and Conflict Resolution"],
  },
  {
    id: "difficult-conversations",
    label: "Handling difficult conversations",
    description: "Stay calm when navigating feedback, tension, or disagreement.",
    categories: ["Negotiation and Conflict Resolution", "Assertiveness"],
  },
  {
    id: "networking",
    label: "Networking",
    description: "Introduce yourself purposefully at campus events and mixers.",
    categories: ["Networking", "Everyday Conversations"],
  },
  {
    id: "leadership",
    label: "Leadership",
    description: "Align teammates, delegate cleanly, and handle group friction.",
    categories: ["Leadership", "Classroom and Group Discussions"],
  },
  {
    id: "clear-ideas",
    label: "Expressing ideas clearly",
    description: "Turn scattered thoughts into crisp, structured explanations.",
    categories: ["Public Speaking", "Classroom and Group Discussions"],
  },
  {
    id: "reducing-nervousness",
    label: "Reducing nervousness while communicating",
    description: "Build steady pacing and composure through low-stakes repetition.",
    categories: ["Everyday Conversations", "Spontaneous Questions"],
  },
];

export const STRUGGLE_OPTIONS: Array<{
  id: StruggleOptionId;
  label: string;
  hint: string;
}> = [
  {
    id: "starting-conversations",
    label: "Starting conversations",
    hint: "Finding a natural opening line without overthinking.",
  },
  {
    id: "speaking-groups",
    label: "Speaking in front of groups",
    hint: "Managing nerves when multiple eyes are on you.",
  },
  {
    id: "unexpected-questions",
    label: "Answering unexpected questions",
    hint: "Thinking clearly when caught off guard.",
  },
  {
    id: "organising-thoughts",
    label: "Organising thoughts",
    hint: "Structuring a clear beginning, proof point, and close.",
  },
  {
    id: "expressing-disagreement",
    label: "Expressing disagreement",
    hint: "Pushing back politely without sounding defensive.",
  },
  {
    id: "unfamiliar-people",
    label: "Talking to unfamiliar people",
    hint: "Navigating events, labs, or new teams.",
  },
  {
    id: "handling-pressure",
    label: "Handling pressure",
    hint: "Staying steady during tough follow-ups or interruptions.",
  },
  {
    id: "explaining-complex",
    label: "Explaining complex ideas",
    hint: "Translating technical or detailed topics simply.",
  },
];

export const AGE_RANGES = ["18–20", "21–23", "24–26", "27+"] as const;

export const ROLE_STATUS_OPTIONS: Array<{
  value: RoleStatus;
  label: string;
  detail: string;
}> = [
  {
    value: "student",
    label: "College Student",
    detail: "Preparing for classes, clubs, presentations & campus placements",
  },
  {
    value: "graduate",
    label: "Fresh Graduate",
    detail: "Navigating job interviews, networking & early career transitions",
  },
  {
    value: "professional",
    label: "Early-Career Professional",
    detail: "Leading standups, cross-team discussions & stakeholder updates",
  },
];

export const PRACTICE_FREQUENCY_OPTIONS = [
  { value: "rarely", label: "Rarely — mostly avoid speaking up" },
  { value: "occasionally", label: "Occasionally — only when required" },
  { value: "weekly", label: "A few times a week" },
  { value: "almost-daily", label: "Almost every day" },
] as const;

export const DAILY_MINUTES_OPTIONS = [
  { value: 10, label: "10 min / day", hint: "Light daily drill" },
  { value: 15, label: "15 min / day", hint: "Balanced steady habit" },
  { value: 25, label: "25 min / day", hint: "Simulation + real-world mission" },
  { value: 40, label: "40 min / day", hint: "Intensive placement / sprint mode" },
] as const;

export const LEARNING_STYLE_OPTIONS: Array<{
  value: LearningStyle;
  label: string;
  description: string;
}> = [
  {
    value: "structured-drills",
    label: "Structured drills first",
    description: "Step-by-step frameworks and guided interactive practice before real-world steps.",
  },
  {
    value: "real-world-challenges",
    label: "Action & real-world missions",
    description: "Small real-life communication challenges paired with quick reflection.",
  },
  {
    value: "peer-discussion",
    label: "Peer groups & workshops",
    description: "Learning alongside peers in circles, prompts, and live meetups.",
  },
  {
    value: "mixed",
    label: "Balanced blend",
    description: "Combine simulated practice, real-world missions, and community sprints.",
  },
];

export const COMMITMENT_OPTIONS: Array<{
  days: CommitmentDuration;
  title: string;
  subtitle: string;
  bestFor: string;
}> = [
  {
    days: 7,
    title: "7-day sprint",
    subtitle: "High-focus momentum for an upcoming interview, presentation, or class.",
    bestFor: "Quick confidence reset",
  },
  {
    days: 10,
    title: "10-day growth challenge",
    subtitle: "Build steady habit loops across simulations and everyday missions.",
    bestFor: "Balanced habit starter",
  },
  {
    days: 30,
    title: "30-day development journey",
    subtitle: "Deep transformation from baseline hesitation to consistent real-world presence.",
    bestFor: "Full semester or career readiness",
  },
];

export const POPULAR_CITIES = [
  "Bengaluru",
  "Mumbai",
  "Delhi NCR",
  "Hyderabad",
  "Pune",
  "Chennai",
] as const;

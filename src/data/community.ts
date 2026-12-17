import { CommunityPost, CommunityPrompt, PeerPracticeGroup } from "@/types/verbalrise";

export const SAMPLE_PEER_GROUPS: PeerPracticeGroup[] = [
  {
    id: "group-campus-voices",
    name: "Campus Voices & Class Confidence",
    focusArea: "Speaking up in lectures, tutorials & group discussions",
    cadence: "Twice-weekly async prompts + Friday recap",
    sampleMemberCount: 18,
    description:
      "A low-pressure sample peer cohort for students practising raising questions and sharing structured points in class.",
    isSampleDemo: true,
  },
  {
    id: "group-placement-ready",
    name: "Placement & Interview Builders",
    focusArea: "Crisp self-intros, behavioural answers & follow-up defence",
    cadence: "3 prompt sprints per week",
    sampleMemberCount: 24,
    description:
      "Final-year students and fresh graduates refining STAR answers and concise project storytelling.",
    isSampleDemo: true,
  },
  {
    id: "group-everyday-clarity",
    name: "Everyday Conversation Circle",
    focusArea: "Starting conversations & active listening",
    cadence: "Weekly micro-mission sharing",
    sampleMemberCount: 15,
    description:
      "Practising warm openers, remembering names, and exiting conversations naturally without awkwardness.",
    isSampleDemo: true,
  },
  {
    id: "group-assertive-leads",
    name: "Assertive Teammates & Student Leads",
    focusArea: "Constructive disagreement, alignment & boundaries",
    cadence: "Weekly case discussion",
    sampleMemberCount: 12,
    description:
      "Club coordinators, capstone leads, and young associates working through real team friction calmly.",
    isSampleDemo: true,
  },
];

export const COMMUNITY_PROMPTS: CommunityPrompt[] = [
  {
    id: "prompt-weekly-2min",
    groupId: "group-campus-voices",
    title: "Weekly Challenge: The 3-Sentence Class Contribution",
    prompt:
      "Write how you would chime into a class or team discussion where everyone seems stuck on the first idea. Use: Acknowledge → Add one angle → Ask or propose.",
    skillFocus: "Response Structure",
    cadenceLabel: "Weekly Challenge",
  },
  {
    id: "prompt-weekly-intro",
    groupId: "group-placement-ready",
    title: "Speaking Challenge: 40-Second Project Pitch",
    prompt:
      "Describe one project or college initiative in 3–4 clear sentences for a non-specialist listener. Focus on problem, your specific action, and what changed.",
    skillFocus: "Clarity",
    cadenceLabel: "Speaking Challenge",
  },
  {
    id: "prompt-weekly-disagree",
    groupId: "group-assertive-leads",
    title: "Group Discussion: Polite Pushback Script",
    prompt:
      "Share a respectful way to tell a senior teammate that a Friday deadline won't hold without hurting trust.",
    skillFocus: "Assertiveness",
    cadenceLabel: "Peer Discussion",
  },
];

export const INITIAL_SAMPLE_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: "sample-post-1",
    promptId: "prompt-weekly-2min",
    groupId: "group-campus-voices",
    authorName: "Riya K. (Sample Member)",
    authorTag: "3rd Year CS • Bengaluru",
    isCurrentUser: false,
    isSampleMember: true,
    content:
      "I liked the initial onboarding flow idea, though I noticed new students mostly drop off at verification. What if we test a two-step preview on just 15 volunteers tomorrow before building the full database?",
    createdAt: "2026-12-14T10:15:00.000Z",
    reactions: { helpful: 6, clearStructure: 8, relatable: 3 },
    userReacted: [],
  },
  {
    id: "sample-post-2",
    promptId: "prompt-weekly-intro",
    groupId: "group-placement-ready",
    authorName: "Devansh M. (Sample Member)",
    authorTag: "Final Year Mech • Pune",
    isCurrentUser: false,
    isSampleMember: true,
    content:
      "Last semester our robotics club kept losing track of borrowed sensors before competitions. I built a QR checkout sheet with automated reminders for 40 members, which cut missing components down to zero over two fests.",
    createdAt: "2026-12-15T08:40:00.000Z",
    reactions: { helpful: 5, clearStructure: 7, relatable: 4 },
    userReacted: [],
  },
  {
    id: "sample-post-3",
    promptId: "prompt-weekly-disagree",
    groupId: "group-assertive-leads",
    authorName: "Shruti N. (Sample Member)",
    authorTag: "Analyst • Hyderabad",
    isCurrentUser: false,
    isSampleMember: true,
    content:
      "I want Friday's client deck to feel solid, and right now the validation checks still need 6 hours. Can we lock the core summary by Friday 2 PM and share the appendix Monday morning?",
    createdAt: "2026-12-15T14:20:00.000Z",
    reactions: { helpful: 9, clearStructure: 5, relatable: 7 },
    userReacted: [],
  },
];

export const SAMPLE_COHORT_LEADERBOARD = [
  { id: "sample-lb-1", name: "Riya K. (Sample Member)", city: "Bengaluru", points: 245, streak: 6 },
  { id: "sample-lb-2", name: "Devansh M. (Sample Member)", city: "Pune", points: 210, streak: 5 },
  { id: "sample-lb-3", name: "Shruti N. (Sample Member)", city: "Hyderabad", points: 175, streak: 4 },
  { id: "sample-lb-4", name: "Karan T. (Sample Member)", city: "Mumbai", points: 130, streak: 3 },
] as const;

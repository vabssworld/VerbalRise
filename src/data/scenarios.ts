import { PracticeScenario } from "@/types/verbalrise";

export const PRACTICE_SCENARIOS: PracticeScenario[] = [
  {
    id: "scenario-professor-feasibility",
    title: "Defending your project feasibility to a sceptical professor",
    category: "Classroom and Group Discussions",
    difficulty: "Intermediate",
    estimatedMinutes: 8,
    skillFocus: "Response Structure",
    context:
      "You are presenting your semester capstone proposal in front of your faculty guide, Prof. Deshmukh. She appreciates the ambition but doubts whether a three-person team can validate real user data and ship a reliable prototype within ten weeks.",
    userRole: "Student team lead presenting the capstone proposal",
    otherRole: "Faculty guide questioning feasibility and scope",
    otherPersonName: "Prof. Deshmukh",
    learningObjective:
      "Acknowledge valid constraints calmly, narrow scope cleanly, and defend feasibility with concrete milestones or evidence.",
    openingLine:
      "The problem statement makes sense, but honestly, ten weeks is tight for three students. What makes you confident this won't stall halfway through data collection?",
    targetKeywords: [
      "week",
      "scope",
      "milestone",
      "pilot",
      "data",
      "user",
      "prototype",
      "test",
      "risk",
      "phase",
      "measure",
    ],
    coachingTips: [
      "Acknowledge the 10-week constraint directly instead of brushing it aside.",
      "Name a concrete phase-one boundary (e.g., 20 pilot participants or a scoped MVP).",
      "Commit to a check-in metric so your professor sees risk management.",
    ],
    strongExampleSummary:
      "That's a fair concern — ten weeks isn't enough for a campus-wide rollout, so we deliberately split the project into two phases. In weeks 1–4, we'll only test core workflow reliability with 25 student volunteers from one department, using an existing survey baseline. If validation hits 70% completion by week 5, we expand; otherwise we refine the narrow prototype so we still deliver verified insights on time.",
    stages: [
      {
        stage: 1,
        label: "Feasibility challenge",
        partnerMessage:
          "The problem statement makes sense, but honestly, ten weeks is tight for three students. What makes you confident this won't stall halfway through data collection?",
        expectedElements: ["scope boundary", "timeline or milestone", "evidence/pilot plan"],
      },
      {
        stage: 2,
        label: "Resource & fallback probe",
        partnerMessage:
          "Suppose only half your target participants respond by week four. What is your concrete fallback so your grade and evaluation rubric aren't stuck waiting?",
        expectedElements: ["contingency plan", "specific threshold", "alternative data source"],
      },
      {
        stage: 3,
        label: "Decision & next milestone",
        partnerMessage:
          "Alright, that feels more grounded. Before I sign off today, what specific deliverable will you bring to next Friday's review?",
        expectedElements: ["clear deliverable", "owner/timeline", "measurable review criterion"],
      },
    ],
  },
  {
    id: "scenario-behavioral-conflict",
    title: "Handling an unexpected interview probe on a missed deadline",
    category: "Interviews",
    difficulty: "Intermediate",
    estimatedMinutes: 8,
    skillFocus: "Response Structure",
    context:
      "You are in a final-round campus placement interview for an analyst/product role. The interviewer asks about a time a team deliverable slipped and challenges your personal accountability.",
    userRole: "Candidate in final-round placement interview",
    otherRole: "Hiring manager probing accountability and reflection",
    otherPersonName: "Rohan (Hiring Manager)",
    learningObjective:
      "Use a structured Situation–Action–Result frame without blaming teammates or hiding behind vague phrasing.",
    openingLine:
      "Tell me about a project where your team missed a deadline or deliverable. What specifically was your fault, and how did you handle the conversation?",
    targetKeywords: [
      "deadline",
      "owned",
      "team",
      "example",
      "result",
      "learned",
      "changed",
      "communicated",
      "client",
      "delay",
      "impact",
    ],
    coachingTips: [
      "Own your specific part clearly in the first two sentences.",
      "Include one tangible corrective action and measurable outcome.",
      "Avoid vague phrasing like 'things got messy' or blaming external people alone.",
    ],
    strongExampleSummary:
      "During our college fest analytics project, I underestimated the data-cleaning step by three days, which delayed the sponsor dashboard. Instead of waiting until the review, I flagged the slip 48 hours early, proposed delivering the top three metrics first, and paired with a teammate to automate validation. We hit the revised window and used a pre-check checklist on every handoff afterward.",
    stages: [
      {
        stage: 1,
        label: "Accountability question",
        partnerMessage:
          "Tell me about a project where your team missed a deadline or deliverable. What specifically was your fault, and how did you handle the conversation?",
        expectedElements: ["specific incident", "personal ownership", "action taken"],
      },
      {
        stage: 2,
        label: "Follow-up pressure",
        partnerMessage:
          "Fair, though plenty of candidates say they 'communicated early.' What actually changed in how you worked afterwards?",
        expectedElements: ["system change", "concrete habit or process", "evidence it worked"],
      },
      {
        stage: 3,
        label: "Team relevance",
        partnerMessage:
          "If that exact crunch happened in your first month on our team with an external stakeholder waiting, what would your first two steps be?",
        expectedElements: ["triage step", "stakeholder communication", "realistic timeline"],
      },
    ],
  },
  {
    id: "scenario-tell-me-about-yourself",
    title: "Opening an entry-level interview with 'Tell me about yourself'",
    category: "Interviews",
    difficulty: "Beginner",
    estimatedMinutes: 6,
    skillFocus: "Clarity",
    context:
      "You just sat down for your first internship or graduate interview. You want to sound focused, grounded, and relevant within 45–60 seconds rather than reciting your entire marksheet.",
    userRole: "Student / graduate candidate",
    otherRole: "First-round recruiter evaluating clarity and fit",
    otherPersonName: "Meera (Campus Recruiter)",
    learningObjective:
      "Connect your current focus, one concrete project proof point, and why this role fits in under 100 words.",
    openingLine:
      "Thanks for making time today. Before we dive into the role details, walk me through who you are and what brings you to this team.",
    targetKeywords: [
      "project",
      "built",
      "role",
      "experience",
      "because",
      "learned",
      "interested",
      "impact",
      "team",
      "focus",
    ],
    coachingTips: [
      "Follow Present → Proof → Purpose rather than listing childhood or every semester course.",
      "Anchor with one concrete project, club initiative, or internship result.",
      "End with a clear bridge to why you want this specific role.",
    ],
    strongExampleSummary:
      "I'm a final-year B.Tech student focused on applied data workflows and user research. Last semester, I led a four-person campus project that cut registration drop-offs by redesigning the onboarding survey after interviewing 30 freshmen. I'm excited about this analyst role because it blends structured problem solving with talking directly to users.",
    stages: [
      {
        stage: 1,
        label: "Opening prompt",
        partnerMessage:
          "Thanks for making time today. Before we dive into the role details, walk me through who you are and what brings you to this team.",
        expectedElements: ["current background", "concrete proof point", "connection to role"],
      },
      {
        stage: 2,
        label: "Interest probe",
        partnerMessage:
          "Interesting — lots of applicants mention campus projects. What specifically stood out to you about our product or problem space?",
        expectedElements: ["specific reason", "curiosity or insight", "relevant skill match"],
      },
      {
        stage: 3,
        label: "Strength & growth edge",
        partnerMessage:
          "And if we asked your closest teammate what you're strongest at versus what you're actively improving, what would they say?",
        expectedElements: ["balanced self-awareness", "concrete example", "active improvement"],
      },
    ],
  },
  {
    id: "scenario-keynote-audience-hook",
    title: "Opening a 5-minute campus talk when the room feels distracted",
    category: "Public Speaking",
    difficulty: "Beginner",
    estimatedMinutes: 7,
    skillFocus: "Presentation Practice",
    context:
      "You are about to speak to 60 students at a college seminar right after lunch. Phones are out and energy is low. You need an opening that earns attention in the first 20 seconds.",
    userRole: "Student speaker addressing 60 peers",
    otherRole: "Event host / audience representative reacting to your opening",
    otherPersonName: "Siddharth (Seminar Host)",
    learningObjective:
      "Avoid apologetic or generic openings and hook listeners with a relatable question, tension, or crisp preview.",
    openingLine:
      "You've got the mic! Half the hall is still glancing at their phones — how do you open your first 30 seconds and draw them in?",
    targetKeywords: [
      "imagine",
      "question",
      "today",
      "story",
      "moment",
      "three",
      "reason",
      "experience",
      "you",
      "why",
    ],
    coachingTips: [
      "Open with a direct scenario, crisp question, or contrast — never 'Hi everyone, sorry I'm nervous.'",
      "Give listeners a one-sentence map of what they'll walk away with.",
      "Keep sentences crisp enough to breathe cleanly between thoughts.",
    ],
    strongExampleSummary:
      "Raise your hand if you've ever had the exact answer in your head during a class discussion, waited ten seconds too long, and watched someone else say it. That ten-second gap cost me two internship pitches last year. Over the next four minutes, I want to share the three small habits that helped me bridge it.",
    stages: [
      {
        stage: 1,
        label: "Opening hook",
        partnerMessage:
          "You've got the mic! Half the hall is still glancing at their phones — how do you open your first 30 seconds and draw them in?",
        expectedElements: ["engaging hook", "relatable tension", "clear topic preview"],
      },
      {
        stage: 2,
        label: "Audience scepticism",
        partnerMessage:
          "Okay, people looked up. Now someone in the third row whispers, 'Is this just generic motivation?' How do you transition into your first concrete point?",
        expectedElements: ["concrete story or data", "practical takeaway", "clear signpost"],
      },
      {
        stage: 3,
        label: "Memorable close",
        partnerMessage:
          "You have 30 seconds left before Q&A. How do you land your final takeaway so they remember one action tomorrow?",
        expectedElements: ["single clear action", "strong final line", "no trailing off"],
      },
    ],
  },
  {
    id: "scenario-everyday-cafeteria-chat",
    title: "Starting a natural conversation at a campus event or break",
    category: "Everyday Conversations",
    difficulty: "Beginner",
    estimatedMinutes: 6,
    skillFocus: "Listening and Questioning",
    context:
      "You arrived early to an orientation mixer and are standing near someone from another department. Neither of you knows anyone else yet.",
    userRole: "Attendee looking to break the ice naturally",
    otherRole: "Fellow student / newcomer waiting for the session to start",
    otherPersonName: "Ananya (Design Student)",
    learningObjective:
      "Start with a relaxed situational observation, ask open questions, and keep the exchange balanced rather than one-sided.",
    openingLine:
      "(Glances up from her notebook while waiting for the session) Hey — is this the right hall for the afternoon workshop?",
    targetKeywords: [
      "yes",
      "what",
      "how",
      "which",
      "department",
      "looking",
      "project",
      "name",
      "excited",
      "work",
    ],
    coachingTips: [
      "Answer warmly, share one tiny detail about yourself, and ask an open 'what/how' question.",
      "Build directly on what she mentions rather than pivoting immediately back to yourself.",
      "Keep tone conversational rather than interview-like.",
    ],
    strongExampleSummary:
      "Yes, this is the right room — I'm Dev, studying electronics here. It's my first time attending one of these cross-department sessions. What drew you to sign up for today's topic?",
    stages: [
      {
        stage: 1,
        label: "First icebreaker",
        partnerMessage:
          "(Glances up from her notebook while waiting for the session) Hey — is this the right hall for the afternoon workshop?",
        expectedElements: ["warm confirmation", "brief intro", "open follow-up question"],
      },
      {
        stage: 2,
        label: "Deepening thread",
        partnerMessage:
          "Awesome, thanks! I'm Ananya, second-year interaction design. Honestly I came because our team struggled to pitch our last studio concept cleanly. What are you hoping to get out of today?",
        expectedElements: ["acknowledging her context", "honest personal share", "bridging question"],
      },
      {
        stage: 3,
        label: "Natural transition",
        partnerMessage:
          "Sounds like we're working on similar challenges! The host is walking up to the mic — how do you wrap up smoothly before it starts?",
        expectedElements: ["warm closing", "name recall or next touchpoint", "low-pressure cue"],
      },
    ],
  },
  {
    id: "scenario-assertive-teammate-workload",
    title: "Addressing uneven contribution with a project teammate",
    category: "Assertiveness",
    difficulty: "Intermediate",
    estimatedMinutes: 8,
    skillFocus: "Assertiveness",
    context:
      "Two days before a graded group submission, one teammate hasn't pushed their section and keeps replying 'will do it tonight'. You need to address it directly without triggering defensiveness.",
    userRole: "Project teammate seeking reliable delivery",
    otherRole: "Overcommitted teammate avoiding concrete commitments",
    otherPersonName: "Kabir (Teammate)",
    learningObjective:
      "State the concrete impact calmly, ask what is blocking them, and lock in a verifiable checkpoint.",
    openingLine:
      "Hey, I saw your message. Don't worry, I'll definitely finish the slides tonight after my lab — trust me.",
    targetKeywords: [
      "concern",
      "deadline",
      "tonight",
      "time",
      "checkpoint",
      "help",
      "split",
      "need",
      "section",
      "specific",
      "submit",
    ],
    coachingTips: [
      "Name the exact risk ('we submit Friday at 9 AM and still need integration time') rather than attacking character.",
      "Ask if something is blocking them or if scope needs splitting now.",
      "Agree on a concrete time and deliverable (e.g., draft link by 9 PM).",
    ],
    strongExampleSummary:
      "I appreciate you wanting to wrap it up tonight, Kabir. My worry is that if we only see slides tomorrow morning, we won't have time to test the demo flow together before the 9 AM submission. Is anything blocking your section right now, and can we agree to review a rough outline at 9:30 PM tonight or split the remaining two slides now?",
    stages: [
      {
        stage: 1,
        label: "Vague reassurance",
        partnerMessage:
          "Hey, I saw your message. Don't worry, I'll definitely finish the slides tonight after my lab — trust me.",
        expectedElements: ["specific deadline impact", "calm boundary", "concrete checkpoint or question"],
      },
      {
        stage: 2,
        label: "Pushback / defensiveness",
        partnerMessage:
          "Look, I've been swamped with two assignments too. Why are you micro-managing me right now?",
        expectedElements: ["de-escalation", "shared goal", "clear non-negotiable time"],
      },
      {
        stage: 3,
        label: "Firm agreement",
        partnerMessage:
          "Okay, fair — I probably underestimated the overlap. What exactly do you need from me by tonight so we don't miss review?",
        expectedElements: ["explicit deliverable", "exact time", "support offer if needed"],
      },
    ],
  },
  {
    id: "scenario-leadership-alignment",
    title: "Aligning a divided student club committee on event scope",
    category: "Leadership",
    difficulty: "Advanced",
    estimatedMinutes: 9,
    skillFocus: "Assertiveness",
    context:
      "You lead a 12-member campus club committee. Half the members want an ambitious 300-person summit; the operations leads warn budget and logistics can't support more than 120 attendees.",
    userRole: "Club coordinator facilitating alignment",
    otherRole: "Operations lead pushing back on unrealistic scale",
    otherPersonName: "Neha (Operations Lead)",
    learningObjective:
      "Synthesize competing priorities, anchor on criteria, and guide a clear decision with owners.",
    openingLine:
      "Honestly, if the marketing team keeps pushing for 300 registrations, operations is going to burn out before mid-sems. Either we cap it at 120 or someone else handles venue permits.",
    targetKeywords: [
      "criteria",
      "cap",
      "budget",
      "phase",
      "quality",
      "goal",
      "owner",
      "decide",
      "volunteer",
      "120",
      "option",
    ],
    coachingTips: [
      "Validate operational capacity before proposing a middle path.",
      "Tie the decision to quality of experience rather than ego.",
      "End with explicit decision criteria and next owner.",
    ],
    strongExampleSummary:
      "You're right to flag capacity before permits lock in, Neha — burning out ops helps nobody. Our core goal is high participation and smooth speakers, not empty headcount. Let's cap in-person seats at 120 so logistics stay realistic, and offer a livestream overflow for the rest if marketing still wants broader reach. How does that affect your permit checklist?",
    stages: [
      {
        stage: 1,
        label: "Capacity pushback",
        partnerMessage:
          "Honestly, if the marketing team keeps pushing for 300 registrations, operations is going to burn out before mid-sems. Either we cap it at 120 or someone else handles venue permits.",
        expectedElements: ["empathy for workload", "shared goal anchor", "structured option"],
      },
      {
        stage: 2,
        label: "Marketing pushback",
        partnerMessage:
          "Marketing just chimed in saying 120 looks small to sponsors. How do you resolve both sides in the next 60 seconds?",
        expectedElements: ["trade-off clarity", "value framing for sponsors", "firm decision"],
      },
      {
        stage: 3,
        label: "Action closure",
        partnerMessage:
          "Alright, that makes sense. Who owns what by Monday so both teams leave aligned?",
        expectedElements: ["named owners", "deadline", "shared check-in"],
      },
    ],
  },
  {
    id: "scenario-networking-alumni",
    title: "Connecting with an alumnus after a panel session",
    category: "Networking",
    difficulty: "Beginner",
    estimatedMinutes: 6,
    skillFocus: "Listening and Questioning",
    context:
      "An alumnus working in product operations just finished speaking at your college. Three minutes remain before she heads to the exit, and you want to make a thoughtful impression without immediately asking for a referral.",
    userRole: "Student introducing yourself post-panel",
    otherRole: "Visiting alumna with tight schedule",
    otherPersonName: "Priya (Alumna, Product Ops)",
    learningObjective:
      "Reference one specific takeaway from her talk, connect it briefly to your work, and ask one crisp question.",
    openingLine:
      "Thanks so much for coming to the panel! Did you have a quick question before I grab my cab?",
    targetKeywords: [
      "panel",
      "point",
      "working",
      "curious",
      "question",
      "project",
      "learn",
      "follow",
      "advice",
      "grateful",
    ],
    coachingTips: [
      "Reference one specific idea she shared rather than saying 'Great talk!'",
      "Keep your intro to two lines and ask a thoughtful question.",
      "Do not lead with 'Can you refer me?' — ask to stay in touch thoughtfully.",
    ],
    strongExampleSummary:
      "Hi Priya, I'm Aarav, a third-year student here. Your point about shadowing customer support before suggesting process fixes really clicked because I'm currently running a campus feedback study. When you joined your first team, how did you earn trust quickly while observing?",
    stages: [
      {
        stage: 1,
        label: "Brief window",
        partnerMessage:
          "Thanks so much for coming to the panel! Did you have a quick question before I grab my cab?",
        expectedElements: ["specific talk reference", "brief self-intro", "thoughtful question"],
      },
      {
        stage: 2,
        label: "Follow-up depth",
        partnerMessage:
          "Good question — mostly by documenting friction clearly rather than jumping in with criticism. Are you hoping to explore ops roles after graduation?",
        expectedElements: ["honest interest", "specific learning focus", "concise answer"],
      },
      {
        stage: 3,
        label: "Follow-up ask",
        partnerMessage:
          "My cab just pulled up — feel free to drop a note on LinkedIn if you want to stay in touch!",
        expectedElements: ["warm thank you", "specific follow-up hook", "respectful close"],
      },
    ],
  },
  {
    id: "scenario-negotiation-internship-scope",
    title: "Negotiating realistic internship hours during exam week",
    category: "Negotiation and Conflict Resolution",
    difficulty: "Advanced",
    estimatedMinutes: 8,
    skillFocus: "Assertiveness",
    context:
      "You are doing a part-time remote internship while in college. Your manager just assigned a heavy research sprint during your university mid-semester exams and expects daily check-ins.",
    userRole: "Student intern balancing exams and delivery",
    otherRole: "Startup manager needing sprint output",
    otherPersonName: "Vikram (Team Lead)",
    learningObjective:
      "Communicate constraints proactively, protect core deliverables, and propose a concrete swap rather than simply saying 'I'm too busy'.",
    openingLine:
      "Hey, we really need this competitor audit wrapped by Thursday evening before Friday's founder review. Can you take point on the full 15-company deck this week?",
    targetKeywords: [
      "exam",
      "deliver",
      "priority",
      "scope",
      "thursday",
      "hour",
      "top",
      "propose",
      "next",
      "trade",
      "schedule",
    ],
    coachingTips: [
      "Lead with commitment to Friday's founder review before stating your exam window.",
      "Propose narrowing from 15 companies to the top 6 high-priority competitors by Thursday, or pairing.",
      "Give exact available hours so your manager can plan reliably.",
    ],
    strongExampleSummary:
      "I want to make sure Friday's founder review has strong material. Since my university mid-sem exams run Tuesday through Thursday morning, I only have about 8 focused hours before Thursday evening. Rather than stretching thin across 15 companies, could I deliver deep analysis on the top 6 priorities by Thursday 6 PM and finish the remaining 9 over the weekend?",
    stages: [
      {
        stage: 1,
        label: "Urgent request",
        partnerMessage:
          "Hey, we really need this competitor audit wrapped by Thursday evening before Friday's founder review. Can you take point on the full 15-company deck this week?",
        expectedElements: ["clear constraint", "commitment to outcome", "scoped counter-proposal"],
      },
      {
        stage: 2,
        label: "Manager hesitation",
        partnerMessage:
          "Six might feel light if the founders ask about regional players. What if we need broader coverage by Friday morning?",
        expectedElements: ["trade-off option", "quick table/summary bridge", "realistic time commitment"],
      },
      {
        stage: 3,
        label: "Alignment",
        partnerMessage:
          "That compromise actually works well. Confirm the exact handoff plan so I can update the deck tracker.",
        expectedElements: ["exact deliverables", "timestamp", "follow-up boundary"],
      },
    ],
  },
  {
    id: "scenario-spontaneous-panel-question",
    title: "Answering an unexpected question on stage with zero prep",
    category: "Spontaneous Questions",
    difficulty: "Advanced",
    estimatedMinutes: 7,
    skillFocus: "Spontaneous Communication",
    context:
      "During Q&A after a group presentation, an audience member asks an angle your team didn't explicitly research. You need to stay composed without bluffing.",
    userRole: "Presenter taking live Q&A",
    otherRole: "Audience member asking an unscripted curveball",
    otherPersonName: "Dr. Nair (Panel Judge)",
    learningObjective:
      "Pause, frame what you know vs don't know honestly, and bridge to how your team would test the unknown.",
    openingLine:
      "Interesting prototype — but what happens to your model if rural users only have intermittent 2G connectivity and shared family phones? Did you test that?",
    targetKeywords: [
      "honestly",
      "test",
      "currently",
      "however",
      "offline",
      "next",
      "data",
      "approach",
      "constraint",
      "phase",
    ],
    coachingTips: [
      "Never fabricate data you didn't collect — judges spot bluffing immediately.",
      "Bridge cleanly: Acknowledge the gap → Share relevant principle → State how you'd validate it.",
      "Stay concise (3–5 crisp sentences).",
    ],
    strongExampleSummary:
      "That's an important edge case we haven't tested directly yet — our current pilot focused on campus Wi-Fi users. However, the submission flow only sends text payloads under 4 KB, so low bandwidth wouldn't break the core step. In our next iteration, we'd add offline queue caching and test it explicitly with shared-device scenarios.",
    stages: [
      {
        stage: 1,
        label: "Unscripted curveball",
        partnerMessage:
          "Interesting prototype — but what happens to your model if rural users only have intermittent 2G connectivity and shared family phones? Did you test that?",
        expectedElements: ["honest admission", "relevant technical/design bridge", "next validation step"],
      },
      {
        stage: 2,
        label: "Follow-up challenge",
        partnerMessage:
          "Shared phones also raise privacy concerns if multiple people see personal feedback. How would you protect user comfort there?",
        expectedElements: ["empathy for user", "simple practical safeguard", "concise structure"],
      },
      {
        stage: 3,
        label: "Synthesis",
        partnerMessage:
          "Appreciate the honesty. In one sentence, what is the biggest assumption your team wants to validate next?",
        expectedElements: ["single crisp priority", "clear rationale"],
      },
    ],
  },
  {
    id: "scenario-spontaneous-table-topics",
    title: "60-second impromptu response at a speaking circle",
    category: "Spontaneous Questions",
    difficulty: "Beginner",
    estimatedMinutes: 5,
    skillFocus: "Spontaneous Communication",
    context:
      "You're at a weekly speaking circle and get handed a prompt on the spot. Your goal is a calm 3-part mini-answer (Point → Story/Example → Takeaway).",
    userRole: "Speaker answering a spontaneous prompt",
    otherRole: "Speaking circle moderator",
    otherPersonName: "Tariq (Circle Moderator)",
    learningObjective:
      "Avoid rambling when thinking on your feet by anchoring on one clear stance and one real-life example.",
    openingLine:
      "Here's your prompt: 'When is it better to stay quiet and listen versus speak up early?' Take a breath and share your take.",
    targetKeywords: [
      "believe",
      "example",
      "when",
      "listen",
      "speak",
      "first",
      "because",
      "situation",
      "learned",
    ],
    coachingTips: [
      "Pick a clear stance in sentence one instead of hedging both sides endlessly.",
      "Give one tiny everyday example (a class, meeting, or group chat).",
      "Land a one-line closing summary.",
    ],
    strongExampleSummary:
      "I think it's best to listen first when you're new to the context, and speak up early when a shared mistake or exclusion is about to happen. For example, in my first lab team I listened for ten minutes to learn how people worked, then spoke up immediately when we were skipping safety checks. Listening earns clarity; speaking early protects the team.",
    stages: [
      {
        stage: 1,
        label: "Impromptu prompt",
        partnerMessage:
          "Here's your prompt: 'When is it better to stay quiet and listen versus speak up early?' Take a breath and share your take.",
        expectedElements: ["clear thesis", "concrete example", "short closing takeaway"],
      },
      {
        stage: 2,
        label: "Counter-example probe",
        partnerMessage:
          "Great framing — what if someone always uses 'I'm just listening' as an excuse to stay invisible in class or standups?",
        expectedElements: ["nuanced boundary", "practical rule of thumb"],
      },
    ],
  },
  {
    id: "scenario-assertive-office-feedback",
    title: "Asking a manager for clearer expectations without sounding unsure",
    category: "Negotiation and Conflict Resolution",
    difficulty: "Intermediate",
    estimatedMinutes: 7,
    skillFocus: "Listening and Questioning",
    context:
      "You started your first job two months ago. Your manager gave vague feedback ('Make the update more executive-ready') and you want clarity before redoing hours of work.",
    userRole: "Junior associate seeking actionable criteria",
    otherRole: "Busy team lead giving quick high-level feedback",
    otherPersonName: "Sonal (Team Lead)",
    learningObjective:
      "Ask sharp clarifying questions and confirm priorities in two minutes.",
    openingLine:
      "I glanced at your draft report — it's thorough, just make it a bit more executive-ready before tomorrow's sync, okay?",
    targetKeywords: [
      "specific",
      "priority",
      "summary",
      "decision",
      "example",
      "length",
      "confirm",
      "focus",
      "metric",
    ],
    coachingTips: [
      "Propose two concrete guesses ('Do you mean leading with a 3-bullet decision summary or cutting the raw tables?') instead of asking 'What do you mean?'",
      "Confirm what success looks like before leaving the conversation.",
    ],
    strongExampleSummary:
      "Got it, happy to tighten it before tomorrow. To make sure I focus on the right change: would 'executive-ready' mostly mean putting a three-bullet decision summary at the top and moving the raw breakdown to an appendix, or highlighting budget risks more prominently?",
    stages: [
      {
        stage: 1,
        label: "Vague feedback",
        partnerMessage:
          "I glanced at your draft report — it's thorough, just make it a bit more executive-ready before tomorrow's sync, okay?",
        expectedElements: ["specific options", "constructive tone", "clarifying question"],
      },
      {
        stage: 2,
        label: "Quick clarification",
        partnerMessage:
          "Mainly the top summary — leadership only reads the first half page before asking about risk. Keep the appendix though.",
        expectedElements: ["confirm understanding", "next check-in", "clear close"],
      },
    ],
  },
];

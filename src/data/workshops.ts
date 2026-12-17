import { WorkshopItem } from "@/types/verbalrise";

export const WORKSHOPS_CATALOG: WorkshopItem[] = [
  {
    id: "ws-speak-without-fear",
    title: "Speak Without Fear",
    description:
      "Foundational live workshop focused on pacing, breathing before openings, and completing your first structured 2-minute talk without rushing.",
    skillFocus: "Presentation Practice",
    facilitatorLabel: "Communication Coach (Demo Facilitator)",
    durationLabel: "90 minutes",
    format: "Hybrid",
    city: "Bengaluru & Live Online",
    priceINR: 199,
    vrEnabledPilotNote: "Planned optional VR room-simulation warm-up at partner campus labs.",
    sessions: [
      {
        id: "ws-swf-sat",
        dateLabel: "Sat, 10 Jan 2027",
        timeLabel: "10:30 AM – 12:00 PM IST",
        venueOrLink: "Indiranagar Community Studio + Zoom (Demo)",
        totalSeats: 20,
        sampleBookedSeats: 14,
      },
      {
        id: "ws-swf-wed",
        dateLabel: "Wed, 14 Jan 2027",
        timeLabel: "6:30 PM – 8:00 PM IST",
        venueOrLink: "Live Online Cohort Room (Demo)",
        totalSeats: 24,
        sampleBookedSeats: 16,
      },
    ],
  },
  {
    id: "ws-think-on-feet",
    title: "Think on Your Feet",
    description:
      "Hands-on drills for answering unexpected questions in vivas, interviews, and Q&A using 3-step structural bridges instead of rambling.",
    skillFocus: "Spontaneous Communication",
    facilitatorLabel: "Speaking Circle Mentor (Demo Facilitator)",
    durationLabel: "75 minutes",
    format: "Live Online",
    city: "Online (Pan-India)",
    priceINR: 149,
    sessions: [
      {
        id: "ws-tof-sun",
        dateLabel: "Sun, 11 Jan 2027",
        timeLabel: "4:00 PM – 5:15 PM IST",
        venueOrLink: "Live Online Cohort Room (Demo)",
        totalSeats: 18,
        sampleBookedSeats: 15,
      },
      {
        id: "ws-tof-thu",
        dateLabel: "Thu, 15 Jan 2027",
        timeLabel: "7:00 PM – 8:15 PM IST",
        venueOrLink: "Live Online Cohort Room (Demo)",
        totalSeats: 18,
        sampleBookedSeats: 18, // Full demo session to verify capacity blocking!
      },
    ],
  },
  {
    id: "ws-master-interview",
    title: "Master the Interview",
    description:
      "Live peer-and-mentor mock interview lab covering crisp introductions, accountability answers, and handling tough follow-up probes.",
    skillFocus: "Response Structure",
    facilitatorLabel: "Placement Coach (Demo Facilitator)",
    durationLabel: "2 hours",
    format: "In-person",
    city: "Bengaluru",
    priceINR: 249,
    vrEnabledPilotNote: "Future partner-college VR interview room module planned for 2027 pilot.",
    sessions: [
      {
        id: "ws-mi-sat",
        dateLabel: "Sat, 17 Jan 2027",
        timeLabel: "11:00 AM – 1:00 PM IST",
        venueOrLink: "Koramangala Learning Hub (Demo)",
        totalSeats: 16,
        sampleBookedSeats: 11,
      },
      {
        id: "ws-mi-sun",
        dateLabel: "Sun, 25 Jan 2027",
        timeLabel: "11:00 AM – 1:00 PM IST",
        venueOrLink: "Koramangala Learning Hub (Demo)",
        totalSeats: 16,
        sampleBookedSeats: 7,
      },
    ],
  },
  {
    id: "ws-express-ideas",
    title: "Express Your Ideas",
    description:
      "Learn how to distil technical or complex thoughts into clear 90-second explanations that classmates, founders, and managers grasp immediately.",
    skillFocus: "Clarity",
    facilitatorLabel: "Curriculum Lead (Demo Facilitator)",
    durationLabel: "90 minutes",
    format: "Live Online",
    city: "Online (Pan-India)",
    priceINR: 149,
    sessions: [
      {
        id: "ws-ei-tue",
        dateLabel: "Tue, 13 Jan 2027",
        timeLabel: "6:30 PM – 8:00 PM IST",
        venueOrLink: "Live Online Cohort Room (Demo)",
        totalSeats: 20,
        sampleBookedSeats: 9,
      },
    ],
  },
  {
    id: "ws-assertiveness-difficult",
    title: "Assertiveness and Difficult Conversations",
    description:
      "Practise stating boundaries, handling uneven group work, and disagreeing respectfully without passive silence or sharp conflict.",
    skillFocus: "Assertiveness",
    facilitatorLabel: "Workplace Communication Mentor (Demo Facilitator)",
    durationLabel: "90 minutes",
    format: "Hybrid",
    city: "Bengaluru & Live Online",
    priceINR: 199,
    sessions: [
      {
        id: "ws-adc-sat",
        dateLabel: "Sat, 24 Jan 2027",
        timeLabel: "3:00 PM – 4:30 PM IST",
        venueOrLink: "HSR Co-learning Space + Zoom (Demo)",
        totalSeats: 18,
        sampleBookedSeats: 10,
      },
    ],
  },
  {
    id: "ws-leadership-communication",
    title: "Leadership Through Communication",
    description:
      "Designed for student club leads, project captains, and new managers: running decisive meetings, delegating cleanly, and aligning divided teams.",
    skillFocus: "Listening and Questioning",
    facilitatorLabel: "Leadership Facilitator (Demo Facilitator)",
    durationLabel: "2 hours",
    format: "In-person",
    city: "Bengaluru",
    priceINR: 249,
    vrEnabledPilotNote: "Candidate scenario for campus auditorium & stakeholder VR pilot.",
    sessions: [
      {
        id: "ws-ltc-sun",
        dateLabel: "Sun, 18 Jan 2027",
        timeLabel: "10:00 AM – 12:00 PM IST",
        venueOrLink: "Indiranagar Community Studio (Demo)",
        totalSeats: 16,
        sampleBookedSeats: 8,
      },
    ],
  },
];

"use client";

import * as React from "react";
import { z } from "zod";
import {
  Building2,
  CheckCircle2,
  Compass,
  Glasses,
  LineChart,
  MessageSquare,
  Users,
} from "lucide-react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { formatShortDate } from "@/lib/utils";

const enquirySchema = z.object({
  institutionName: z.string().trim().min(3, "Enter the institution name."),
  contactPerson: z.string().trim().min(2, "Enter the contact person's name."),
  workEmail: z.string().trim().email("Enter a valid institutional email address."),
  studentCount: z.string().trim().min(1, "Select approximate student cohort size."),
  city: z.string().trim().min(2, "Enter the campus city."),
  programmeInterest: z.string().trim().min(1, "Select an interested programme."),
  message: z.string().trim().min(10, "Add a brief note about your cohort goals (10+ chars)."),
});

const INSTITUTIONAL_MODULES = [
  {
    title: "Student Communication Programmes",
    detail: "Semester-aligned speaking & clarity tracks personalised to student placement and classroom readiness.",
    icon: MessageSquare,
  },
  {
    title: "Campus Speaking Challenges",
    detail: "Cohort-wide 7-day and 10-day speaking sprints encouraging real classroom participation.",
    icon: Compass,
  },
  {
    title: "Interview & GD Readiness",
    detail: "Multi-turn interview defence drills and structured group discussion practice before campus drives.",
    icon: CheckCircle2,
  },
  {
    title: "Peer Practice Circles & Workshops",
    detail: "Facilitated small-group campus circles paired with leadership and assertiveness workshops.",
    icon: Users,
  },
  {
    title: "Institutional Activity View",
    detail: "Aggregate cohort participation, mission completions, and practice frequency tracking (planned partner reporting).",
    icon: LineChart,
  },
  {
    title: "Optional Future VR Modules",
    detail: "Partner-enabled VR auditorium and interview simulations planned for controlled campus labs.",
    icon: Glasses,
  },
];

export default function ForCollegesPage() {
  const { store, submitCollegeEnquiry } = useApp();

  const [institutionName, setInstitutionName] = React.useState("");
  const [contactPerson, setContactPerson] = React.useState("");
  const [workEmail, setWorkEmail] = React.useState("");
  const [studentCount, setStudentCount] = React.useState("100–300 students");
  const [city, setCity] = React.useState("Bengaluru");
  const [programmeInterest, setProgrammeInterest] = React.useState(
    "Placement & Interview Communication Track"
  );
  const [message, setMessage] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submittedConfirmation, setSubmittedConfirmation] = React.useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const result = enquirySchema.safeParse({
      institutionName,
      contactPerson,
      workEmail,
      studentCount,
      city,
      programmeInterest,
      message,
    });

    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    submitCollegeEnquiry(result.data);
    setSubmittedConfirmation(true);
    setInstitutionName("");
    setContactPerson("");
    setWorkEmail("");
    setMessage("");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Institutional Value Proposition */}
          <div className="lg:col-span-6 space-y-6">
            <Badge variant="teal">Institutional Partnerships</Badge>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#122138] leading-tight">
              Practical communication readiness for colleges and universities
            </h1>
            <p className="text-sm sm:text-base text-[#4B5A70] leading-relaxed">
              Move beyond one-off soft-skills lectures. VerbalRise equips placement cells, student clubs, and academic departments with daily interactive practice, real-world campus missions, and facilitated peer circles.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {INSTITUTIONAL_MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <Card key={mod.title} className="bg-white">
                    <CardContent className="p-4 space-y-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAF4F5] text-[#1C6E7D]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <h2 className="font-display text-sm font-semibold text-[#122138]">
                        {mod.title}
                      </h2>
                      <p className="text-xs text-[#4B5A70] leading-relaxed">
                        {mod.detail}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Right: Validated Enquiry Form */}
          <div className="lg:col-span-6 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 text-[#E46036]">
                  <Building2 className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Campus Pilot Enquiry
                  </span>
                </div>
                <CardTitle className="mt-1">Request a campus pilot conversation</CardTitle>
                <CardDescription>
                  In this prototype, enquiries are validated and saved locally in your browser so evaluators can inspect the submission workflow.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {submittedConfirmation ? (
                  <div className="rounded-2xl border border-[#C4E3D4] bg-[#ECF6F1] p-5 space-y-3 mb-5">
                    <div className="flex items-center gap-2 text-[#1E5C44] font-semibold text-sm">
                      <CheckCircle2 className="h-5 w-5" />
                      <span>Enquiry saved locally for pilot demonstration</span>
                    </div>
                    <p className="text-xs text-[#1E5C44] leading-relaxed">
                      Thank you — your institutional details have been recorded locally below. In production, this routes directly to the VerbalRise campus partnerships team.
                    </p>
                  </div>
                ) : null}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="col-inst"
                      className="block text-xs font-semibold text-[#122138] mb-1.5"
                    >
                      Institution Name *
                    </label>
                    <Input
                      id="col-inst"
                      value={institutionName}
                      onChange={(e) => {
                        setInstitutionName(e.target.value);
                        if (submittedConfirmation) setSubmittedConfirmation(false);
                      }}
                      placeholder="e.g., BMS Institute of Technology"
                    />
                    {errors.institutionName ? (
                      <p role="alert" className="text-xs text-[#C23B3B] mt-1">{errors.institutionName}</p>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="col-contact"
                        className="block text-xs font-semibold text-[#122138] mb-1.5"
                      >
                        Contact Person *
                      </label>
                      <Input
                        id="col-contact"
                        value={contactPerson}
                        onChange={(e) => setContactPerson(e.target.value)}
                        placeholder="Dr. Meenakshi Rao"
                      />
                      {errors.contactPerson ? (
                        <p role="alert" className="text-xs text-[#C23B3B] mt-1">{errors.contactPerson}</p>
                      ) : null}
                    </div>
                    <div>
                      <label
                        htmlFor="col-email"
                        className="block text-xs font-semibold text-[#122138] mb-1.5"
                      >
                        Work Email *
                      </label>
                      <Input
                        id="col-email"
                        type="email"
                        value={workEmail}
                        onChange={(e) => setWorkEmail(e.target.value)}
                        placeholder="placement@college.edu.in"
                      />
                      {errors.workEmail ? (
                        <p role="alert" className="text-xs text-[#C23B3B] mt-1">{errors.workEmail}</p>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="col-count"
                        className="block text-xs font-semibold text-[#122138] mb-1.5"
                      >
                        Approximate Student Count
                      </label>
                      <Select
                        id="col-count"
                        value={studentCount}
                        onChange={(e) => setStudentCount(e.target.value)}
                      >
                        <option value="Under 100 students">Under 100 students</option>
                        <option value="100–300 students">100–300 students</option>
                        <option value="300–1,000 students">300–1,000 students</option>
                        <option value="1,000+ students">1,000+ students</option>
                      </Select>
                    </div>
                    <div>
                      <label
                        htmlFor="col-city"
                        className="block text-xs font-semibold text-[#122138] mb-1.5"
                      >
                        City *
                      </label>
                      <Input
                        id="col-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Bengaluru"
                      />
                      {errors.city ? (
                        <p role="alert" className="text-xs text-[#C23B3B] mt-1">{errors.city}</p>
                      ) : null}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="col-prog"
                      className="block text-xs font-semibold text-[#122138] mb-1.5"
                    >
                      Interested Programme
                    </label>
                    <Select
                      id="col-prog"
                      value={programmeInterest}
                      onChange={(e) => setProgrammeInterest(e.target.value)}
                    >
                      <option value="Placement & Interview Communication Track">
                        Placement & Interview Communication Track
                      </option>
                      <option value="First-Year Campus Confidence & Speaking Circles">
                        First-Year Campus Confidence & Speaking Circles
                      </option>
                      <option value="Student Leadership & Facilitation Workshops">
                        Student Leadership & Facilitation Workshops
                      </option>
                      <option value="Full Semester Cohort + Optional Future VR Pilot">
                        Full Semester Cohort + Optional Future VR Pilot
                      </option>
                    </Select>
                  </div>

                  <div>
                    <label
                      htmlFor="col-msg"
                      className="block text-xs font-semibold text-[#122138] mb-1.5"
                    >
                      Cohort Goals & Timeline *
                    </label>
                    <Textarea
                      id="col-msg"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share which semester or placement cycle you are planning for..."
                    />
                    {errors.message ? (
                      <p role="alert" className="text-xs text-[#C23B3B] mt-1">{errors.message}</p>
                    ) : null}
                  </div>

                  <Button type="submit" variant="primary" className="w-full">
                    Submit Campus Enquiry
                  </Button>
                </form>
              </CardContent>
            </Card>

            {store.collegeEnquiries.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Locally Saved Enquiries ({store.collegeEnquiries.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {store.collegeEnquiries.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-[#122138]">
                          {item.institutionName} ({item.city})
                        </p>
                        <Badge variant="success">Saved Locally</Badge>
                      </div>
                      <p className="text-[#4B5A70]">
                        {item.contactPerson} • {item.workEmail} • {item.studentCount}
                      </p>
                      <p className="text-[#69778B]">
                        {item.programmeInterest} • {formatShortDate(item.submittedAt)}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

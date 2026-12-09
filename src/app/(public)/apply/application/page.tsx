import Link from "next/link";
import { redirect } from "next/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PageHeader } from "@/components/bte/page-header";
import { getBTESession } from "@/lib/auth/bte-session";
import { signInHref } from "@/lib/auth/sign-in-path";
import { formatCalendarDate, formatWatDateTime } from "@/lib/format/dates";
import { createClient } from "@/lib/supabase/server";
import { ApplicationForm } from "./application-form";

export const metadata = { title: "Your chapter application" };

const text = (value: string | null) => value ?? "";
const year = (value: number | null) => (value ? String(value) : "");

export default async function ApplicationPage() {
  const session = await getBTESession();
  if (!session) redirect(signInHref("/apply/application"));

  // Reads as the signed-in student. Row level security returns their own
  // person record and applications, and nothing else of theirs is needed.
  const supabase = await createClient();
  const { data: person, error: personError } = await supabase
    .from("people")
    .select("id")
    .eq("auth_user_id", session.bteSub)
    .maybeSingle();
  if (personError) throw new Error("Your application could not be loaded.");
  if (!person) redirect("/apply");

  const { data: app, error } = await supabase
    .from("applications")
    .select("*")
    .eq("lead_person_id", person.id)
    .not("status", "in", "(withdrawn,declined,lapsed)")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("Your application could not be loaded.");
  if (!app) redirect("/apply");

  const { data: cohort } = await supabase
    .from("cohorts")
    .select("name, applications_close_at")
    .eq("id", app.cohort_id)
    .maybeSingle();

  const crumbs = [{ href: "/apply", label: "Apply to start a chapter" }];

  if (app.status !== "draft") {
    return (
      <>
        <PageHeader
          title="Your chapter application"
          description={[app.campus_name, cohort?.name]
            .filter(Boolean)
            .join(", ")}
          crumbs={crumbs}
        />
        <Alert className="max-w-prose">
          <AlertTitle>Application submitted</AlertTitle>
          <AlertDescription>
            {app.submitted_at
              ? `You submitted this application on ${formatWatDateTime(app.submitted_at)}. `
              : ""}
            The BTE Campus team reviews applications after the window closes.
          </AlertDescription>
        </Alert>
        <p className="mt-6 max-w-prose text-body text-ink">
          <Link
            href="/campuses"
            className="text-navy underline focus-visible:outline-solid"
          >
            See the campuses with a chapter
          </Link>
        </p>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Your chapter application"
        description={
          cohort?.applications_close_at
            ? `Draft for the ${cohort.name}. Submit by ${formatCalendarDate(cohort.applications_close_at)}.`
            : "Draft. You can save it and come back."
        }
        crumbs={crumbs}
      />
      <ApplicationForm
        draft={{
          id: app.id,
          campusName: text(app.campus_name),
          campusCity: text(app.campus_city),
          leadGraduationYear: year(app.lead_graduation_year),
          assistantName: text(app.assistant_name),
          assistantEmail: text(app.assistant_email),
          assistantGraduationYear: year(app.assistant_graduation_year),
          trackRecord: text(app.track_record),
          videoUrl: text(app.video_url),
          answerProblem: text(app.answer_problem),
          answerFaithMethod: text(app.answer_faith_method),
          answerFailure: text(app.answer_failure),
          availabilityNote: text(app.availability_note),
        }}
      />
    </>
  );
}

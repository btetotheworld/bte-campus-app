import { Alert, AlertDescription } from "@/components/ui/alert";
import { PageHeader } from "@/components/bte/page-header";
import { JoinApplicationFields } from "./join-application-fields";
import { loadJoinDepartment } from "./join-data";

export const metadata = { title: "Apply to join BTE" };

export default async function JoinApplicationPage({
  searchParams,
}: {
  searchParams: Promise<{ department?: string | string[] }>;
}) {
  const { department: requested } = await searchParams;
  const requestedId = typeof requested === "string" ? requested : undefined;
  const department = await loadJoinDepartment(requestedId);
  return (
    <>
      <PageHeader
        title={
          department ? `Apply to join ${department.name}` : "Apply to join BTE"
        }
        description="Tell us how you would like to contribute to BTE."
      />
      {requestedId && !department ? (
        <Alert className="mb-6 max-w-prose">
          <AlertDescription>
            That department is not open for applications. You can still apply to
            join BTE below.
          </AlertDescription>
        </Alert>
      ) : null}
      <JoinApplicationFields department={department} />
    </>
  );
}

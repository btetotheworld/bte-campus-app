import { EmptyState } from "@/components/bte/empty-state";
import { PageHeader } from "@/components/bte/page-header";
import { StatusBadge } from "@/components/bte/status-badge";
import { loadPublicProfile, publicBadgeLabel } from "./public-profile-data";

export const metadata = { title: "BTE profile" };

function linkLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    // The database only stores https links, so this is a fallback, not a path.
    return url;
  }
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const profile = await loadPublicProfile((await params).id);
  return (
    <>
      <PageHeader
        title={profile.fullName}
        description="A verified member of the BTE team."
      />
      {profile.bio ? (
        <p className="mb-12 max-w-prose text-body text-ink">{profile.bio}</p>
      ) : null}
      {profile.socialLinks.length ? (
        <section className="mb-12" aria-labelledby="links-title">
          <h2 id="links-title" className="mb-6 text-h2">
            Links
          </h2>
          <ul className="flex flex-col gap-2">
            {profile.socialLinks.map((url) => (
              <li key={url}>
                <a
                  href={url}
                  rel="me noopener noreferrer"
                  className="inline-flex min-h-(--control-height-touch) items-center text-navy underline focus-visible:outline-solid"
                >
                  {linkLabel(url)}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="badges-title">
        <h2 id="badges-title" className="mb-6 text-h2">
          BTE badges
        </h2>
        {profile.badges.length ? (
          <div className="flex flex-wrap gap-2">
            {profile.badges.map((badge) => (
              <StatusBadge
                key={`${badge.kind}-${badge.awardedAt}`}
                label={publicBadgeLabel(badge.kind)}
              />
            ))}
          </div>
        ) : (
          <EmptyState message="This person has no BTE badges yet." />
        )}
      </section>
    </>
  );
}

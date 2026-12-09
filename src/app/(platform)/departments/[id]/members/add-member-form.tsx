"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { assignMembership } from "@/lib/actions/memberships";
import { MEMBERSHIP_ROLE_LABELS } from "@/lib/people/membership-roles";
import type { AssignableMembershipRole } from "@/lib/schemas/memberships";
import { FormField } from "@/components/bte/form-field";
import { SearchableSelect } from "@/components/bte/searchable-select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AddMemberForm({
  departmentId,
  people,
  roles,
  onCancel,
  onAdded,
}: {
  departmentId: string;
  people: { id: string; full_name: string }[];
  roles: readonly AssignableMembershipRole[];
  onCancel: () => void;
  onAdded: () => void;
}) {
  const router = useRouter();
  const [role, setRole] = useState<string>("member");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setPending(true);
    const data = new FormData(event.currentTarget);
    try {
      const result = await assignMembership({
        departmentId,
        personId: String(data.get("personId") ?? ""),
        role,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
      onAdded();
    } catch {
      setError(
        "The request could not be completed. Check the member list before trying again."
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>The member was not added</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <FormField
        id="personId"
        label="Person"
        hint="Type a name to search. Inactive people are not listed."
      >
        <SearchableSelect
          id="personId"
          name="personId"
          disabled={pending}
          emptyMessage="No person matches that name."
          options={people.map((person) => ({
            value: person.id,
            label: person.full_name,
          }))}
        />
      </FormField>
      <FormField
        id="role"
        label="Role"
        hint="Only the roles you are allowed to assign are listed."
      >
        <Select value={role} onValueChange={setRole} disabled={pending}>
          <SelectTrigger
            id="role"
            className="w-full focus-visible:outline-solid"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roles.map((value) => (
              <SelectItem key={value} value={value}>
                {MEMBERSHIP_ROLE_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      <div className="flex flex-wrap justify-end gap-3">
        <Button
          type="button"
          variant="secondary"
          size="touch"
          disabled={pending}
          onClick={onCancel}
          className="focus-visible:outline-solid"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="touch"
          loading={pending}
          className="focus-visible:outline-solid"
        >
          {pending ? "Adding member" : "Add member"}
        </Button>
      </div>
    </form>
  );
}

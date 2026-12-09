import { describe, expect, it } from "vitest";
import {
  assignAuthority,
  assignMembershipSchema,
  endAuthority,
  endMembershipSchema,
} from "@/lib/schemas/memberships";

const departmentId = "11111111-1111-1111-1111-100000000001";
const personId = "11111111-1111-1111-1111-100000000002";

describe("assignMembershipSchema", () => {
  it("accepts a department, person and assignable role", () => {
    expect(
      assignMembershipSchema.safeParse({
        departmentId,
        personId,
        role: "member",
      }).success
    ).toBe(true);
  });

  it("never assigns founder through a department", () => {
    expect(
      assignMembershipSchema.safeParse({
        departmentId,
        personId,
        role: "founder",
      }).success
    ).toBe(false);
  });

  it("rejects fields outside the write contract", () => {
    expect(
      assignMembershipSchema.safeParse({
        departmentId,
        personId,
        role: "member",
        started_at: "2020-01-01",
      }).success
    ).toBe(false);
  });

  it("rejects a malformed person", () => {
    const result = assignMembershipSchema.safeParse({
      departmentId,
      personId: "",
      role: "member",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      "Choose a person from the list."
    );
  });
});

describe("endMembershipSchema", () => {
  it("accepts a membership id only", () => {
    expect(
      endMembershipSchema.safeParse({ membershipId: personId }).success
    ).toBe(true);
    expect(
      endMembershipSchema.safeParse({
        membershipId: personId,
        ended_at: "2020-01-01",
      }).success
    ).toBe(false);
  });
});

describe("membership authority", () => {
  it.each([
    ["coordinator", "founder"],
    ["campus_lead", "chapter_lead_assigner"],
    ["assistant_lead", "chapter_lead_assigner"],
    ["practitioner", "people"],
    ["member", "people"],
  ] as const)("assigning %s needs %s", (role, authority) => {
    expect(assignAuthority(role)).toBe(authority);
  });

  it.each([
    ["coordinator", "founder"],
    ["campus_lead", "founder"],
    ["assistant_lead", "founder"],
    ["practitioner", "people"],
    ["member", "people"],
  ] as const)("ending %s needs %s", (role, authority) => {
    expect(endAuthority(role)).toBe(authority);
  });
});

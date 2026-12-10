import { always, type ApprovalConfiguration } from "eve/tools/approval";
import { listEnv, optionalEnv } from "../config/env";

export function mayApprove(principal: { principalId: string; authenticator: string }): boolean {
  if (listEnv("RELEASE_APPROVERS").includes(principal.principalId)) return true;
  return optionalEnv("ALLOW_LOCAL_APPROVAL") === "true" && !principal.principalId.startsWith("slack:");
}

/** Every call pauses; only a named approver can say yes. Anyone may say no. */
export function approverOnly<Input>(
  prompt: (input: Input) => string,
): ApprovalConfiguration<Input> {
  return {
    request: always(),
    prompt: ({ input }) => prompt(input as Input),
    response: ({ response }) =>
      response.decision === "deny" || mayApprove(response.principal)
        ? { status: "allowed" }
        : { status: "rejected", reason: "Only a release approver can approve this." },
  };
}

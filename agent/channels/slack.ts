import { slackChannel } from "eve/channels/slack";

// Reads SLACK_BOT_TOKEN and SLACK_SIGNING_SECRET.
export default slackChannel({
  threadContext: { since: "last-agent-reply" },
});

import { defineSchedule } from "eve/schedules";
import slack from "../channels/slack";
import { requireEnv } from "../lib/config/env";

export default defineSchedule({
  cron: "30 18 * * 4", // Thursday 18:30, in the timezone below
  timezone: "Asia/Kolkata",
  // Handler form: the run lives in a Slack thread, so people can reply and approve there.
  async run({ to, waitUntil, appAuth }) {
    waitUntil(
      to(slack, {
        channelId: requireEnv("SLACK_REVIEW_CHANNEL_ID"),
        initialMessage: { markdown: "Weekly release notes: drafting now." },
      }).send("Draft this week's release notes. Do not publish.", { auth: appAuth }),
    );
  },
});

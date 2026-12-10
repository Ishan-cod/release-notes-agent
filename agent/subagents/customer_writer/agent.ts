import { defineAgent } from "eve";
import { ollama } from "../../lib/config/model";

// export default defineAgent({
//   description:
//     "Writes customer-facing release note lines in English and Hindi from changes already approved for announcement.",
//   model: ollama("qwen2.5:7b"),
//   modelContextWindowTokens: 8192,
// });

// export default defineAgent({
//   description:
//     "Writes customer-facing release note lines in English and Hindi from changes already approved for announcement.",
//   model: ollama("qwen2.5:1.5b"),
//   modelContextWindowTokens: 32_768,
// });


export default defineAgent({
  description:
    "Writes customer-facing release note lines in English and Hindi from changes already approved for announcement.",
  model: ollama("qwen2.5:7b"),
  modelContextWindowTokens: 32_768,
});

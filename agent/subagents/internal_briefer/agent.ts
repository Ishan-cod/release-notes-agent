import { defineAgent } from "eve";
import { ollama } from "../../lib/config/model";

// export default defineAgent({
//   description: "Writes the internal release briefing for support and sales, covering every change.",
//   model: ollama("qwen2.5:7b"),
//   modelContextWindowTokens: 8192,
//   defaultTools: false,
// });

// export default defineAgent({
//   description: "Writes the internal release briefing for support and sales, covering every change.",
//   model: ollama("qwen2.5:1.5b"),
//   modelContextWindowTokens: 32_768,
//   defaultTools: false,
// });

export default defineAgent({
  description: "Writes the internal release briefing for support and sales, covering every change.",
  model: ollama("qwen2.5:7b"),
  modelContextWindowTokens: 32_768,
  defaultTools: false,
});

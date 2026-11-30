import path from "node:path";
import { fileURLToPath } from "node:url";
import jiti from "jiti";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const importTs = jiti(import.meta.url, {
  alias: {
    "@": path.join(rootDir, "..", "src"),
  },
});

try {
  const { runListMessagesWindowTests } = importTs(
    "../src/features/messages/listMessagesWindow.test.ts",
  );
  runListMessagesWindowTests();
  const { runMessageThreadLayoutTests } = importTs(
    "../src/features/messages/components/conversations/messageThreadLayout.test.ts",
  );
  runMessageThreadLayoutTests();
  console.log("list messages window tests passed");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exit(1);
}
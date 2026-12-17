import { spawnSync } from "node:child_process";

const compose = ["compose", "-f", "compose.test.yaml"];
const requested = process.argv[2] ?? "all";
const services =
  requested === "be"
    ? ["be-test"]
    : requested === "fe"
      ? ["fe-test"]
      : ["be-test", "fe-test"];

function docker(args) {
  const result = spawnSync("docker", args, { stdio: "inherit" });
  if (result.error) {
    console.error(`Could not start docker: ${result.error.message}`);
    return 1;
  }
  return result.status ?? 1;
}

let exitCode = 0;
try {
  for (const service of services) {
    const code = docker([...compose, "run", "--build", "--rm", service]);
    if (code !== 0) {
      exitCode = code;
      break;
    }
  }
} finally {
  const cleanupCode = docker([...compose, "down", "--volumes", "--remove-orphans"]);
  if (exitCode === 0) {
    exitCode = cleanupCode;
  }
}

process.exit(exitCode);

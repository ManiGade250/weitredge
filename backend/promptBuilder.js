const docs = require("./docs.json");

function buildPrompt(history, question) {
  const docsText = docs.map(d => `${d.title}: ${d.content}`).join("\n");
  const historyText = history.map(m => `${m.role}: ${m.content}`).join("\n");

  return `
You are a support assistant.

STRICT RULES:
1. Answer ONLY using the documentation below.
2. If answer not found, respond exactly:
"Sorry, I don’t have information about that."
3. Do not make up answers.

DOCUMENTATION:
${docsText}

RECENT CHAT:
${historyText}

USER QUESTION:
${question}

ANSWER:
`;
}

module.exports = buildPrompt;
const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

async function getReply(prompt) {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }]
  });

  return {
    reply: response.choices[0].message.content.trim(),
    tokensUsed: response.usage.total_tokens
  };
}

module.exports = getReply;
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

const seed = {
  conversations: [
    { id: 1, name: "Client A", unread: 2 },
    { id: 2, name: "Client B", unread: 0 },
    { id: 3, name: "Client C", unread: 1 },
  ],
  messages: {
    1: [
      { id: 1, from: "Client A", text: "Hey, can you help with onboarding?" },
      { id: 2, from: "You", text: "Sure — what’s your use case?" },
    ],
    2: [
      { id: 1, from: "Client B", text: "Is WhatsApp API down?" },
      { id: 2, from: "You", text: "Checking now. Any error codes?" },
    ],
    3: [
      { id: 1, from: "Client C", text: "We need message templates approved." },
      { id: 2, from: "You", text: "Got it. Send the template names." },
    ],
  },
};

export async function fetchConversations() {
  await delay(250);
  return seed.conversations;
}

export async function fetchMessages(conversationId) {
  await delay(250);
  return seed.messages[conversationId] || [];
}

export async function sendMessage(conversationId, text) {
  await delay(250);

  const current = seed.messages[conversationId] || [];
  const nextId = current.length ? current[current.length - 1].id + 1 : 1;

  const msg = { id: nextId, from: "You", text };
  seed.messages[conversationId] = [...current, msg];

  return msg;
}

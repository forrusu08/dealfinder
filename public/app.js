const chatWindow = document.getElementById('chatWindow');
const form = document.getElementById('chatForm');
const input = document.getElementById('messageInput');
const apiKeyInput = document.getElementById('apiKey');
const modelInput = document.getElementById('model');

function appendMessage(role, text) {
  const bubble = document.createElement('div');
  bubble.className = `message ${role}`;
  bubble.textContent = text;
  chatWindow.appendChild(bubble);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function setTyping(isTyping) {
  let typingElement = document.getElementById('typingIndicator');
  if (!typingElement && isTyping) {
    typingElement = document.createElement('div');
    typingElement.id = 'typingIndicator';
    typingElement.className = 'message assistant typing';
    typingElement.textContent = 'DealFinder is comparing options...';
    chatWindow.appendChild(typingElement);
  } else if (typingElement) {
    if (isTyping) {
      typingElement.style.display = 'block';
    } else {
      typingElement.remove();
    }
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message) {
    return;
  }

  appendMessage('user', message);
  input.value = '';
  setTyping(true);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        apiKey: apiKeyInput.value.trim(),
        model: modelInput.value.trim()
      })
    });

    const data = await response.json();
    setTyping(false);

    if (data.reply) {
      appendMessage('assistant', data.reply);
    } else {
      appendMessage('assistant', data.error || 'Something went wrong.');
    }
  } catch (error) {
    setTyping(false);
    appendMessage('assistant', 'The app could not reach the server. Please try again.');
  }
});

appendMessage('assistant', 'Hello! Ask me for a product, budget, or a type of deal and I’ll help you find the smartest option.');

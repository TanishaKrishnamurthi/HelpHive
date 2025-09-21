// helphive.js
// Combined script for HelpHive (registration, session selection, give/take flows,
// mentor-type selection (AI vs Expert), AI chat, expert search/chat, and persistence).

/* ===========================
   Small DOM helpers & state
   =========================== */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const state = {
  currentUser: null,
  sessionType: null,       // 'give' | 'take'
  mentorType: null,        // 'ai' | 'expert'
  selectedTopic: null,
  learningGoals: null,
  pendingSession: null,
  activeChat: null,        // { type:'ai'|'mentor', mentorId?, displayName?, topic?, sessionId? }
  currentExpert: null
};

// persistence key (optional)
const STORAGE_KEY = 'helphive_user_v1';

/* ===========================
   Mock mentors (includes tech & coding)
   =========================== */
const availableMentors = {
  career: [
    { id: 1, name: "Sarah Johnson", experience: "HR Manager, 8 years", rating: 4.8, status: "online" },
    { id: 2, name: "Michael Chen", experience: "Software Engineer, 10 years", rating: 4.9, status: "online" },
    { id: 3, name: "Lisa Rodriguez", experience: "Career Coach, 6 years", rating: 4.7, status: "offline" }
  ],
  finance: [
    { id: 4, name: "David Smith", experience: "Financial Advisor, 12 years", rating: 4.7, status: "online" },
    { id: 5, name: "Jennifer Wang", experience: "Investment Banker, 9 years", rating: 4.6, status: "online" }
  ],
  "mental-health": [
    { id: 6, name: "Dr. Priya Rao", experience: "Licensed Counselor, 7 years", rating: 4.8, status: "online" }
  ],
  yoga: [
    { id: 7, name: "Emma Wilson", experience: "Certified Yoga Instructor, 6 years", rating: 4.9, status: "online" },
    { id: 8, name: "Raj Patel", experience: "Wellness Coach, 5 years", rating: 4.5, status: "offline" }
  ],
  food: [
    { id: 9, name: "Chef Arjun", experience: "Nutritionist & Chef, 8 years", rating: 4.8, status: "online" }
  ],
  student: [
    { id: 14, name: "Prof. Anita", experience: "Teacher, 15 years", rating: 4.9, status: "online" }
  ],
  tech: [
    { id: 10, name: "Amit Verma", experience: "Systems Engineer, 7 years", rating: 4.7, status: "online" },
    { id: 11, name: "Nisha Kumar", experience: "IT Consultant, 5 years", rating: 4.6, status: "online" }
  ],
  coding: [
    { id: 12, name: "Rohit Singh", experience: "Fullstack Dev, 6 years", rating: 4.9, status: "online" },
    { id: 13, name: "Anya Patel", experience: "Software Engineer, 4 years", rating: 4.5, status: "offline" }
  ]
};

/* ===========================
   Utilities
   =========================== */
function escapeHtml(unsafe = '') {
  return String(unsafe).replace(/[&<"'>]/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
}
function saveUser(user) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(user)); } catch (e) { /* ignore */ }
}
function loadUser() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (e) { return null; }
}
function hideAllScreens() {
  const ids = [
    'registration-screen','session-selection-screen','give-session-screen','take-session-screen',
    'mentor-type-screen','ai-mentor-screen','expert-search-screen','expert-results-screen','expert-chat-screen'
  ];
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}
function showRegistration() { hideAllScreens(); $('#registration-screen')?.classList.remove('hidden'); }
function showSessionSelection() { hideAllScreens(); $('#session-selection-screen')?.classList.remove('hidden'); }
function showGiveSession() { hideAllScreens(); $('#give-session-screen')?.classList.remove('hidden'); }
function showTakeSession() { hideAllScreens(); $('#take-session-screen')?.classList.remove('hidden'); }
function showMentorTypeSelection() { hideAllScreens(); $('#mentor-type-screen')?.classList.remove('hidden'); }
function showAIMentor() { hideAllScreens(); $('#ai-mentor-screen')?.classList.remove('hidden'); }
function showExpertSearch() { hideAllScreens(); $('#expert-search-screen')?.classList.remove('hidden'); }
function showExpertResults() { hideAllScreens(); $('#expert-results-screen')?.classList.remove('hidden'); }
function showExpertChat() { hideAllScreens(); $('#expert-chat-screen')?.classList.remove('hidden'); }

/* ===========================
   Registration & expertise
   =========================== */
function initRegistration() {
  // Load saved user
  const saved = loadUser();
  if (saved) {
    state.currentUser = saved;
    updateTagline();
    showSessionSelection();
  } else {
    showRegistration();
  }

  // Expertise tile toggle
  $$('.expertise-item').forEach(item => {
    item.addEventListener('click', () => {
      const cb = item.querySelector('input[type="checkbox"]');
      if (cb) {
        cb.checked = !cb.checked;
        item.classList.toggle('selected', cb.checked);
      }
    });
  });

  // Submit registration
  const regForm = $('#registration-form');
  if (regForm) {
    regForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(regForm);
      const expertise = Array.from(document.querySelectorAll('input[name="expertise"]:checked')).map(cb => cb.value);

      if (expertise.length === 0) {
        alert('Please select at least one area of expertise.');
        return;
      }

      state.currentUser = {
        firstName: fd.get('firstName') || '',
        lastName: fd.get('lastName') || '',
        email: fd.get('email') || '',
        expertise
      };

      saveUser(state.currentUser);
      updateTagline();
      showSessionSelection();
    });
  }
}
function updateTagline() {
  const tag = $('.tagline');
  if (!tag) return;
  if (state.currentUser?.firstName) tag.textContent = `Welcome, ${state.currentUser.firstName}! A hive where everyone shares knowledge.`;
  else tag.textContent = `A hive where everyone shares knowledge.`;
}

/* ===========================
   Session selection (give / take)
   =========================== */
function initSessionSelection() {
  // cards selection
  $$('.session-card').forEach(card => {
    card.addEventListener('click', () => {
      $$('.session-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      state.sessionType = card.dataset.type;
      $('#continue-session').disabled = false;
    });
  });

  $('#continue-session')?.addEventListener('click', () => {
    if (state.sessionType === 'give') showGiveSession();
    else if (state.sessionType === 'take') showTakeSession();
  });

  $('#back-to-profile')?.addEventListener('click', () => {
    showRegistration();
  });
}

/* ===========================
   Give flow (teaching)
   =========================== */
function initGiveFlow() {
  $('#start-teaching')?.addEventListener('click', () => {
    const topic = $('#teach-topic')?.value || '';
    const description = $('#session-description')?.value?.trim() || '';

    if (!topic || !description) {
      alert('Please select a topic and add a short session description.');
      return;
    }

    const session = {
      id: 's_' + Date.now(),
      host: state.currentUser?.email || 'host@helphive.local',
      topic, description, createdAt: new Date().toISOString(), status: 'searching'
    };
    state.pendingSession = session;

    // UI show waiting
    $('#waiting-for-learners')?.classList.remove('hidden');

    // Simulate matching (random)
    const delay = 3000 + Math.floor(Math.random() * 6000);
    setTimeout(() => {
      if (Math.random() < 0.6) {
        session.status = 'matched';
        $('#waiting-for-learners')?.classList.add('hidden');
        const learnerName = `Learner${Math.floor(Math.random()*900+100)}`;
        alert(`👏 ${learnerName} joined your session. Opening chat...`);
        openExpertChat({ id: 'learner_' + Date.now(), name: learnerName, experience: 'Learner', rating: 0, status: 'online' }, true);
      } else {
        // No immediate learner — update message
        const title = $('#waiting-for-learners')?.querySelector('h3');
        if (title) title.textContent = 'No learners found yet — we will notify you when someone joins.';
      }
    }, delay);
  });
}

/* ===========================
   Take flow (learner) — updated to ask mentor type first
   =========================== */
function initTakeFlow() {
  $('#find-mentor')?.addEventListener('click', () => {
    const topic = $('#learn-topic')?.value || '';
    const goals = $('#learning-goals')?.value?.trim() || '';

    if (!topic || !goals) {
      alert('Please choose a topic and describe what you need.');
      return;
    }

    state.selectedTopic = topic;
    state.learningGoals = goals;

    // show the mentor-type screen
    showMentorTypeSelection();
  });

  // Mentor-type card clicks (AI vs Expert)
  $$('.mentor-type-card').forEach(card => {
    card.addEventListener('click', () => {
      $$('.mentor-type-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      state.mentorType = card.dataset.mentorType;
      $('#continue-mentor-type').disabled = false;
    });
  });

  $('#continue-mentor-type')?.addEventListener('click', () => {
    if (state.mentorType === 'ai') {
      // open AI screen and seed with user's goals
      openAIChatWithSeed(state.selectedTopic, state.learningGoals);
    } else {
      // start expert search
      startExpertSearch(state.selectedTopic);
    }
  });

  // Back buttons
  // showTakeSession and showMentorTypeSelection are available as onclick in HTML for some buttons
}

/* ===========================
   AI chat (simple simulated chat)
   =========================== */
function openAIChatWithSeed(topic, goals) {
  showAIMentor();

  // seed chat area
  const messages = $('#ai-chat-messages');
  if (messages) {
    messages.innerHTML = '';
    const seedHtml = `<div class="message ai"><p>Hello! I'm your AI assistant for <strong>${escapeHtml(topic)}</strong>. You said: "${escapeHtml(goals)}". How would you like to start?</p></div>`;
    messages.insertAdjacentHTML('beforeend', seedHtml);
    messages.scrollTop = messages.scrollHeight;
  }

  state.activeChat = { type: 'ai', topic, sessionId: 'ai_' + Date.now() };

  // Attach enter-key behavior to AI input
  const input = $('#ai-chat-input');
  if (input) {
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendAIMessage(); }
    });
  }
}

function sendAIMessage() {
  const input = $('#ai-chat-input');
  if (!input) return;
  const txt = input.value.trim();
  if (!txt) return;
  const messages = $('#ai-chat-messages');
  const userMsg = document.createElement('div');
  userMsg.className = 'message user';
  userMsg.innerHTML = `<p>${escapeHtml(txt)}</p>`;
  messages.appendChild(userMsg);
  input.value = '';
  messages.scrollTop = messages.scrollHeight;

  // simulate typing indicator then reply
  const typing = document.createElement('div');
  typing.className = 'message ai typing';
  typing.innerHTML = `<p>🤖 AI is typing<span class="dots">...</span></p>`;
  messages.appendChild(typing);
  messages.scrollTop = messages.scrollHeight;

  setTimeout(() => {
    typing.remove();
    const replyText = `Here’s a quick suggestion for "${escapeHtml(txt)}": break it into small steps and practice regularly. (AI simulated reply for ${escapeHtml(state.selectedTopic || 'your topic')})`;
    const reply = document.createElement('div');
    reply.className = 'message ai';
    reply.innerHTML = `<p>${replyText}</p>`;
    messages.appendChild(reply);
    messages.scrollTop = messages.scrollHeight;
  }, 800 + Math.random() * 900);
}

/* ===========================
   Expert search & chat
   =========================== */
function startExpertSearch(topic) {
  // show searching animation
  showExpertSearch();
  // simulate search delay
  setTimeout(() => {
    // show results
    state.selectedTopic = topic;
    renderExpertResults(topic);
  }, 1200 + Math.floor(Math.random() * 1400));
}

function renderExpertResults(topic) {
  showExpertResults();
  const list = $('#expert-matches-list');
  if (!list) return;
  list.innerHTML = '';

  const mentors = availableMentors[topic] || [];
  if (mentors.length === 0) {
    list.innerHTML = `<p style="color:#a0a0a0;">No human experts available for this topic right now. Try the AI assistant or choose another topic.</p>`;
    return;
  }

  mentors.forEach(m => {
    const card = document.createElement('div');
    card.className = 'match-card';
    card.innerHTML = `
      <div class="match-info">
        <h4>${escapeHtml(m.name)}</h4>
        <p>${escapeHtml(m.experience)} • Rating: ${m.rating}★</p>
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        <span class="${m.status === 'online' ? 'status-online' : 'status-offline'}" title="${m.status}"></span>
        <button class="btn btn-primary connect-expert-btn" data-expert-id="${m.id}">Connect</button>
      </div>
    `;
    list.appendChild(card);
  });

  // attach listeners
  list.querySelectorAll('.connect-expert-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.expertId;
      const mentor = (availableMentors[state.selectedTopic] || []).find(mm => String(mm.id) === String(id));
      if (mentor) openExpertChat(mentor, false);
    });
  });
}

function openExpertChat(mentor, isLearnerPlaceholder = false) {
  // isLearnerPlaceholder true when host teaching and learner matched (open as expert chat)
  state.currentExpert = mentor;
  showExpertChat();

  // set title/subtitle
  const title = $('#expert-chat-title');
  if (title) title.textContent = isLearnerPlaceholder ? `Private Session with ${mentor.name}` : `Chat with ${mentor.name}`;
  const subtitle = $('#expert-chat-subtitle');
  if (subtitle) subtitle.textContent = isLearnerPlaceholder ? `You're now in a private teaching session.` : `You're now connected with ${mentor.name} (${mentor.experience})`;

  // seed chat
  const messages = $('#expert-chat-messages');
  if (messages) {
    messages.innerHTML = '';
    const seed = `<div class="message ai"><p>${escapeHtml(mentor.name)}: Hi — I'm ${escapeHtml(mentor.name)}. How can I help you today with ${escapeHtml(state.selectedTopic || 'this topic')}?</p></div>`;
    messages.insertAdjacentHTML('beforeend', seed);
    messages.scrollTop = messages.scrollHeight;
  }

  // set activeChat
  state.activeChat = { type: 'mentor', mentorId: mentor.id, displayName: mentor.name, topic: state.selectedTopic, sessionId: 'expert_' + Date.now() };

  // attach enter-key behaviour for expert chat input
  const input = $('#expert-chat-input');
  if (input) {
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendExpertMessage(); }
    });
  }
}

function sendExpertMessage() {
  const input = $('#expert-chat-input');
  if (!input) return;
  const txt = input.value.trim();
  if (!txt) return;
  const messages = $('#expert-chat-messages');

  const userDiv = document.createElement('div');
  userDiv.className = 'message user';
  userDiv.innerHTML = `<p>${escapeHtml(txt)}</p>`;
  messages.appendChild(userDiv);
  input.value = '';
  messages.scrollTop = messages.scrollHeight;

  // simulate expert reply
  setTimeout(() => {
    const replies = [
      "That's a good question — here's an approach you can try...",
      "Try starting with these steps and let me know which one you get stuck on.",
      "I recommend a small exercise: implement a minimal example and share results."
    ];
    const replyText = `${state.currentExpert?.name || 'Mentor'}: ${replies[Math.floor(Math.random() * replies.length)]}`;
    const replyDiv = document.createElement('div');
    replyDiv.className = 'message ai';
    replyDiv.innerHTML = `<p>${escapeHtml(replyText)}</p>`;
    messages.appendChild(replyDiv);
    messages.scrollTop = messages.scrollHeight;
  }, 800 + Math.random() * 900);
}

/* ===========================
   Small helpers & init
   =========================== */
function wireBackButtons() {
  // There are a few inline onclick references in the HTML (showSessionSelection, showTakeSession, showMentorTypeSelection, showExpertResults)
  // Make sure they exist on window so inline handlers work
  window.showSessionSelection = showSessionSelection;
  window.showTakeSession = showTakeSession;
  window.showMentorTypeSelection = showMentorTypeSelection;
  window.showExpertResults = () => renderExpertResults(state.selectedTopic || $('#learn-topic')?.value || '');
}

function initAll() {
  initRegistration();
  initSessionSelection();
  initGiveFlow();
  initTakeFlow();
  wireBackButtons();

  // Small accessibility: focus first input on registration screen
  const firstName = $('#firstName');
  if (firstName && !state.currentUser) firstName.focus();
}

/* Start on DOM ready */
document.addEventListener('DOMContentLoaded', () => {
  initAll();
});

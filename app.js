(() => {
  const STORAGE_KEY = 'solo_roleplay_chat_v1';

  const PRESET_COLORS = [
    '#dfb8e6', '#b8c4e6', '#aee3c4', '#f4d09b',
    '#f2a7a7', '#e8f09c', '#a3e4eb', '#d9d9d9'
  ];

  let state = {
    characters: [],
    chats: [],
    activeChatId: null,
    selectedCharId: null
  };

  let currentTab = 'chats';
  let editingCharId = null;
  let editingChatId = null;
  let editingMsgId = null;

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function getContrastTextColor(hex) {
    if (!hex || hex.length < 7) return '#16141a';
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 135 ? '#16141a' : '#f5f5f5';
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        state = JSON.parse(raw);
      } else {
        const c1 = { id: 'c1', name: 'Charakter A', color: '#dfb8e6' };
        const c2 = { id: 'c2', name: 'Charakter B', color: '#b8c4e6' };
        const c3 = { id: 'c3', name: 'Charakter C', color: '#aee3c4' };
        state.characters = [c1, c2, c3];
        state.chats = [{
          id: 'chat1',
          name: 'Beispiel-Szene',
          participantIds: ['c1', 'c2', 'c3'],
          messages: [
            { id: 'm1', charId: 'c1', text: 'Hallo! Tippe einfach auf eine Nachricht, um sie nachträglich zu bearbeiten.', ts: Date.now() - 120000 },
            { id: 'm2', charId: 'c2', text: 'Unten in der Leiste kannst du ganz schnell zwischen deinen Charakteren wechseln.', ts: Date.now() - 60000 },
            { id: 'm3', charId: 'c3', text: 'Und über das Download-Symbol oben rechts kannst du ein JSON-Backup exportieren oder importieren.', ts: Date.now() }
          ]
        }];
        state.activeChatId = 'chat1';
        state.selectedCharId = 'c1';
        saveState();
      }
    } catch (e) {
      console.error('Fehler beim Laden:', e);
    }
  }

  function getChar(id) { return state.characters.find(c => c.id === id); }
  function getActiveChat() { return state.chats.find(c => c.id === state.activeChatId); }

  const headerTitle = document.getElementById('header-title');
  const backBtn = document.getElementById('back-to-chats-btn');
  const backupBtn = document.getElementById('backup-btn');
  const chatSettingsBtn = document.getElementById('chat-settings-btn');
  const addBtn = document.getElementById('add-btn');

  const viewChats = document.getElementById('view-chats');
  const viewActiveChat = document.getElementById('view-active-chat');
  const viewCharacters = document.getElementById('view-characters');

  const chatsList = document.getElementById('chats-list');
  const chatsEmpty = document.getElementById('chats-empty');
  const charactersList = document.getElementById('characters-list');
  const charactersEmpty = document.getElementById('characters-empty');

  const messagesContainer = document.getElementById('messages-container');
  const chatEmptyMsg = document.getElementById('chat-empty-msg');
  const mainContent = document.getElementById('main-content');

  const composer = document.getElementById('chat-composer');
  const selectorBar = document.getElementById('character-selector-bar');
  const messageInput = document.getElementById('message-input');
  const sendBtn = document.getElementById('send-btn');
  const navBtns = document.querySelectorAll('.nav-btn');

  function switchTab(tab) {
    currentTab = tab;
    viewChats.classList.toggle('active', tab === 'chats');
    viewActiveChat.classList.toggle('active', tab === 'active-chat');
    viewCharacters.classList.toggle('active', tab === 'characters');
    navBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tab));

    if (tab === 'chats') {
      headerTitle.textContent = 'Chats';
      backBtn.classList.add('hidden');
      backupBtn.classList.remove('hidden');
      chatSettingsBtn.classList.add('hidden');
      addBtn.classList.remove('hidden');
      composer.classList.add('hidden');
      renderChatsList();
    } else if (tab === 'characters') {
      headerTitle.textContent = 'Charaktere';
      backBtn.classList.add('hidden');
      backupBtn.classList.remove('hidden');
      chatSettingsBtn.classList.add('hidden');
      addBtn.classList.remove('hidden');
      composer.classList.add('hidden');
      renderCharactersList();
    } else if (tab === 'active-chat') {
      const chat = getActiveChat();
      if (!chat) {
        if (state.chats.length > 0) state.activeChatId = state.chats[0].id;
        else { switchTab('chats'); return; }
      }
      headerTitle.textContent = getActiveChat().name;
      backBtn.classList.remove('hidden');
      backupBtn.classList.add('hidden');
      chatSettingsBtn.classList.remove('hidden');
      addBtn.classList.add('hidden');
      composer.classList.remove('hidden');
      renderActiveChat(true);
    }
  }

  navBtns.forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
  backBtn.addEventListener('click', () => switchTab('chats'));
  addBtn.addEventListener('click', () => {
    if (currentTab === 'chats') openChatModal(null);
    else if (currentTab === 'characters') openCharModal(null);
  });
  chatSettingsBtn.addEventListener('click', () => {
    if (state.activeChatId) openChatModal(state.activeChatId);
  });

  function renderChatsList() {
    chatsList.innerHTML = '';
    if (state.chats.length === 0) { chatsEmpty.classList.remove('hidden'); return; }
    chatsEmpty.classList.add('hidden');

    state.chats.forEach(chat => {
      const card = document.createElement('div');
      card.className = 'card';
      const info = document.createElement('div');
      info.className = 'card-info';
      const title = document.createElement('div');
      title.className = 'card-title';
      title.textContent = chat.name;

      const sub = document.createElement('div');
      sub.className = 'card-sub';
      const participants = chat.participantIds.map(id => getChar(id)).filter(Boolean);
      if (participants.length === 0) sub.textContent = 'Keine Teilnehmer zugewiesen';
      else participants.forEach(p => {
        const chip = document.createElement('span');
        chip.className = 'char-dot-chip';
        chip.textContent = p.name;
        chip.style.backgroundColor = p.color;
        chip.style.color = getContrastTextColor(p.color);
        sub.appendChild(chip);
      });

      info.appendChild(title);
      info.appendChild(sub);

      const editIcon = document.createElement('button');
      editIcon.className = 'icon-btn';
      editIcon.title = 'Chat bearbeiten';
      editIcon.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle><circle cx="5" cy="12" r="1"></circle></svg>';
      editIcon.addEventListener('click', (e) => { e.stopPropagation(); openChatModal(chat.id); });

      card.addEventListener('click', () => {
        state.activeChatId = chat.id;
        saveState();
        switchTab('active-chat');
      });

      card.appendChild(info);
      card.appendChild(editIcon);
      chatsList.appendChild(card);
    });
  }

  function renderCharactersList() {
    charactersList.innerHTML = '';
    if (state.characters.length === 0) { charactersEmpty.classList.remove('hidden'); return; }
    charactersEmpty.classList.add('hidden');

    state.characters.forEach(char => {
      const card = document.createElement('div');
      card.className = 'card';
      const swatch = document.createElement('div');
      swatch.className = 'color-swatch';
      swatch.style.backgroundColor = char.color;
      const info = document.createElement('div');
      info.className = 'card-info';
      const title = document.createElement('div');
      title.className = 'card-title';
      title.textContent = char.name;
      info.appendChild(title);
      card.addEventListener('click', () => openCharModal(char.id));
      card.appendChild(swatch);
      card.appendChild(info);
      charactersList.appendChild(card);
    });
  }

  function renderActiveChat(scrollToBottom = false) {
    const chat = getActiveChat();
    if (!chat) return;

    selectorBar.innerHTML = '';
    const participants = chat.participantIds.map(id => getChar(id)).filter(Boolean);
    const listToShow = participants.length > 0 ? participants : state.characters;
    if (listToShow.length > 0 && !listToShow.some(c => c.id === state.selectedCharId)) {
      state.selectedCharId = listToShow[0].id;
    }

    if (listToShow.length === 0) {
      const hint = document.createElement('span');
      hint.style.fontSize = '0.8rem';
      hint.style.color = '#f0ad4e';
      hint.textContent = 'Erstelle zuerst einen Charakter im Charaktere-Tab.';
      selectorBar.appendChild(hint);
    } else {
      listToShow.forEach(char => {
        const chip = document.createElement('button');
        chip.className = 'selector-chip' + (char.id === state.selectedCharId ? ' active' : '');
        chip.textContent = char.name;
        chip.style.backgroundColor = char.color;
        chip.style.color = getContrastTextColor(char.color);
        chip.addEventListener('click', () => {
          state.selectedCharId = char.id;
          saveState();
          renderActiveChat(false);
          messageInput.focus();
        });
        selectorBar.appendChild(chip);
      });
    }

    messagesContainer.innerHTML = '';
    if (chat.messages.length === 0) {
      chatEmptyMsg.classList.remove('hidden');
    } else {
      chatEmptyMsg.classList.add('hidden');
      chat.messages.forEach(msg => {
        const char = getChar(msg.charId) || { name: 'Gelöscht', color: '#888888' };
        const block = document.createElement('div');
        block.className = 'msg-block';
        const tab = document.createElement('span');
        tab.className = 'msg-author-tab';
        tab.textContent = char.name;
        tab.style.backgroundColor = char.color;
        tab.style.color = getContrastTextColor(char.color);
        const body = document.createElement('div');
        body.className = 'msg-body';
        body.textContent = msg.text;
        const meta = document.createElement('div');
        meta.className = 'msg-meta';
        meta.textContent = new Date(msg.ts).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + (msg.edited ? ' • bearbeitet' : '');
        body.appendChild(meta);
        block.addEventListener('click', () => openMessageModal(msg.id));
        block.appendChild(tab);
        block.appendChild(body);
        messagesContainer.appendChild(block);
      });
    }

    if (scrollToBottom) {
      requestAnimationFrame(() => { mainContent.scrollTop = mainContent.scrollHeight; });
    }
  }

  function sendMessage() {
    const chat = getActiveChat();
    const text = messageInput.value.trim();
    if (!chat || !text || !state.selectedCharId) return;
    chat.messages.push({ id: uid(), charId: state.selectedCharId, text, ts: Date.now() });
    saveState();
    messageInput.value = '';
    messageInput.style.height = 'auto';
    renderActiveChat(true);
  }

  sendBtn.addEventListener('click', sendMessage);
  messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
  });

  function closeAllModals() {
    document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
  }
  document.querySelectorAll('.modal-close, .modal-backdrop').forEach(el => el.addEventListener('click', closeAllModals));

  // CHARACTER MODAL
  const modalChar = document.getElementById('modal-character');
  const charNameInput = document.getElementById('char-name-input');
  const charColorInput = document.getElementById('char-color-input');
  const charPreviewBadge = document.getElementById('char-preview-badge');
  const charDeleteBtn = document.getElementById('char-delete-btn');
  const charSaveBtn = document.getElementById('char-save-btn');
  const colorPresetsEl = document.getElementById('color-presets');

  function updateCharPreview() {
    const color = charColorInput.value;
    charPreviewBadge.textContent = charNameInput.value.trim() || 'Name';
    charPreviewBadge.style.backgroundColor = color;
    charPreviewBadge.style.color = getContrastTextColor(color);
  }

  PRESET_COLORS.forEach(col => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'preset-dot';
    dot.style.backgroundColor = col;
    dot.addEventListener('click', () => { charColorInput.value = col; updateCharPreview(); });
    colorPresetsEl.appendChild(dot);
  });

  charNameInput.addEventListener('input', updateCharPreview);
  charColorInput.addEventListener('input', updateCharPreview);

  function openCharModal(id) {
    editingCharId = id;
    if (id) {
      const char = getChar(id);
      document.getElementById('modal-char-title').textContent = 'Charakter bearbeiten';
      charNameInput.value = char.name;
      charColorInput.value = char.color;
      charDeleteBtn.classList.remove('hidden');
    } else {
      document.getElementById('modal-char-title').textContent = 'Neuer Charakter';
      charNameInput.value = '';
      charColorInput.value = PRESET_COLORS[state.characters.length % PRESET_COLORS.length];
      charDeleteBtn.classList.add('hidden');
    }
    updateCharPreview();
    modalChar.classList.remove('hidden');
    charNameInput.focus();
  }

  charSaveBtn.addEventListener('click', () => {
    const name = charNameInput.value.trim();
    if (!name) return;
    const color = charColorInput.value;
    if (editingCharId) {
      const char = getChar(editingCharId);
      if (char) { char.name = name; char.color = color; }
    } else {
      state.characters.push({ id: uid(), name, color });
    }
    saveState();
    closeAllModals();
    renderCharactersList();
    if (currentTab === 'active-chat') renderActiveChat(false);
  });

  charDeleteBtn.addEventListener('click', () => {
    if (!editingCharId || !confirm('Charakter wirklich löschen?')) return;
    state.characters = state.characters.filter(c => c.id !== editingCharId);
    state.chats.forEach(chat => { chat.participantIds = chat.participantIds.filter(pid => pid !== editingCharId); });
    if (state.selectedCharId === editingCharId) state.selectedCharId = null;
    saveState();
    closeAllModals();
    renderCharactersList();
    if (currentTab === 'active-chat') renderActiveChat(false);
  });

  // CHAT MODAL
  const modalChat = document.getElementById('modal-chat');
  const chatNameInput = document.getElementById('chat-name-input');
  const chatChecklist = document.getElementById('chat-participants-checklist');
  const noCharsWarning = document.getElementById('no-chars-warning');
  const chatDeleteBtn = document.getElementById('chat-delete-btn');
  const chatSaveBtn = document.getElementById('chat-save-btn');

  function openChatModal(id) {
    editingChatId = id;
    const chat = id ? state.chats.find(c => c.id === id) : null;
    document.getElementById('modal-chat-title').textContent = chat ? 'Chat bearbeiten' : 'Neuer Chat';
    chatNameInput.value = chat ? chat.name : '';
    chatDeleteBtn.classList.toggle('hidden', !chat);
    chatChecklist.innerHTML = '';
    if (state.characters.length === 0) {
      noCharsWarning.classList.remove('hidden');
    } else {
      noCharsWarning.classList.add('hidden');
      state.characters.forEach(char => {
        const label = document.createElement('label');
        label.className = 'check-item';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.value = char.id;
        cb.checked = chat ? chat.participantIds.includes(char.id) : true;
        const colorBox = document.createElement('span');
        colorBox.className = 'check-color';
        colorBox.style.backgroundColor = char.color;
        const span = document.createElement('span');
        span.textContent = char.name;
        label.appendChild(cb);
        label.appendChild(colorBox);
        label.appendChild(span);
        chatChecklist.appendChild(label);
      });
    }
    modalChat.classList.remove('hidden');
    chatNameInput.focus();
  }

  chatSaveBtn.addEventListener('click', () => {
    const name = chatNameInput.value.trim() || 'Neuer Chat';
    const checked = Array.from(chatChecklist.querySelectorAll('input:checked')).map(cb => cb.value);
    if (editingChatId) {
      const chat = state.chats.find(c => c.id === editingChatId);
      if (chat) { chat.name = name; chat.participantIds = checked; }
      saveState();
      closeAllModals();
      if (currentTab === 'active-chat') { headerTitle.textContent = name; renderActiveChat(false); }
      else renderChatsList();
    } else {
      const newChat = { id: uid(), name, participantIds: checked, messages: [] };
      state.chats.unshift(newChat);
      state.activeChatId = newChat.id;
      saveState();
      closeAllModals();
      switchTab('active-chat');
    }
  });

  chatDeleteBtn.addEventListener('click', () => {
    if (!editingChatId || !confirm('Chat und alle Nachrichten darin wirklich löschen?')) return;
    state.chats = state.chats.filter(c => c.id !== editingChatId);
    if (state.activeChatId === editingChatId) state.activeChatId = state.chats[0] ? state.chats[0].id : null;
    saveState();
    closeAllModals();
    switchTab('chats');
  });

  // MESSAGE EDIT MODAL
  const modalMsg = document.getElementById('modal-message');
  const editMsgAuthor = document.getElementById('edit-msg-author');
  const editMsgText = document.getElementById('edit-msg-text');
  const msgSaveBtn = document.getElementById('msg-save-btn');
  const msgDeleteBtn = document.getElementById('msg-delete-btn');

  function openMessageModal(msgId) {
    const chat = getActiveChat();
    if (!chat) return;
    const msg = chat.messages.find(m => m.id === msgId);
    if (!msg) return;
    editingMsgId = msgId;
    editMsgAuthor.innerHTML = '';
    state.characters.forEach(char => {
      const opt = document.createElement('option');
      opt.value = char.id;
      opt.textContent = char.name;
      if (char.id === msg.charId) opt.selected = true;
      editMsgAuthor.appendChild(opt);
    });
    editMsgText.value = msg.text;
    modalMsg.classList.remove('hidden');
  }

  msgSaveBtn.addEventListener('click', () => {
    const chat = getActiveChat();
    if (!chat || !editingMsgId) return;
    const msg = chat.messages.find(m => m.id === editingMsgId);
    if (!msg) return;
    msg.charId = editMsgAuthor.value;
    msg.text = editMsgText.value.trim();
    msg.edited = true;
    saveState();
    closeAllModals();
    renderActiveChat(false);
  });

  msgDeleteBtn.addEventListener('click', () => {
    const chat = getActiveChat();
    if (!chat || !editingMsgId || !confirm('Nachricht wirklich löschen?')) return;
    chat.messages = chat.messages.filter(m => m.id !== editingMsgId);
    saveState();
    closeAllModals();
    renderActiveChat(false);
  });

  // BACKUP (EXPORT / IMPORT) MODAL
  const modalBackup = document.getElementById('modal-backup');
  const exportBtn = document.getElementById('export-btn');
  const importTriggerBtn = document.getElementById('import-trigger-btn');
  const importFileInput = document.getElementById('import-file-input');
  const backupStatus = document.getElementById('backup-status');

  function showBackupStatus(msg, isError = false) {
    backupStatus.textContent = msg;
    backupStatus.style.color = isError ? '#ff8a8a' : '#aee3c4';
    backupStatus.classList.remove('hidden');
  }

  backupBtn.addEventListener('click', () => {
    backupStatus.classList.add('hidden');
    modalBackup.classList.remove('hidden');
  });

  exportBtn.addEventListener('click', () => {
    const payload = {
      app: 'solo-chat-pwa',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solo-chat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showBackupStatus('Backup wurde als JSON-Datei heruntergeladen.');
  });

  importTriggerBtn.addEventListener('click', () => {
    importFileInput.value = '';
    importFileInput.click();
  });

  importFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const imported = parsed && parsed.data ? parsed.data : parsed;
        if (!imported || !Array.isArray(imported.characters) || !Array.isArray(imported.chats)) {
          showBackupStatus('Ungültige Backup-Datei.', true);
          return;
        }
        if (!confirm('Alle aktuellen Charaktere und Chats werden durch das Backup ersetzt. Fortfahren?')) return;
        state = {
          characters: imported.characters,
          chats: imported.chats,
          activeChatId: imported.activeChatId || (imported.chats[0] ? imported.chats[0].id : null),
          selectedCharId: imported.selectedCharId || (imported.characters[0] ? imported.characters[0].id : null)
        };
        saveState();
        showBackupStatus(`Import erfolgreich: ${state.characters.length} Charaktere, ${state.chats.length} Chats.`);
        if (currentTab === 'chats') renderChatsList();
        if (currentTab === 'characters') renderCharactersList();
      } catch (err) {
        console.error(err);
        showBackupStatus('Fehler beim Lesen der JSON-Datei.', true);
      }
    };
    reader.readAsText(file, 'utf-8');
  });

  // --- Service Worker Registration ---
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(err => console.log('SW registration failed:', err));
    });
  }

  loadState();
  switchTab('chats');
})();

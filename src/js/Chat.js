import ChatAPI from './api/ChatAPI';

export default class Chat {
  constructor(container, wsUrl = 'ws://localhost:3000') {
    this.container = container;
    this.api = new ChatAPI();
    this.wsUrl = wsUrl;
    this.websocket = null;
    this.user = null;
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleUnload = this.handleUnload.bind(this);
  }

  init() {
    this.bindToDOM();
    this.registerEvents();
  }

  bindToDOM() {
    this.container.innerHTML = `
      <div class="container">
        <h1 class="chat__header">Чат</h1>
        <div class="chat__connect">Войти в чат</div>
        <div class="chat__container hidden">
          <div class="chat__area">
            <div class="chat__messages-container"></div>
            <div class="chat__messages-input">
              <form class="form message__form">
                <div class="form__group">
                  <input
                    type="text"
                    class="form__input message__input"
                    name="message"
                    placeholder="Введите сообщение..."
                    autocomplete="off"
                    required
                  />
                </div>
              </form>
            </div>
          </div>
          <div class="chat__userlist"></div>
        </div>
      </div>

      <div class="modal__form active">
        <div class="modal__background"></div>
        <form class="modal__content nickname__form">
          <div class="modal__header">Выберите псевдоним</div>
          <div class="modal__body">
            <div class="form__group">
              <label class="form__label" for="nickname-input">Псевдоним</label>
              <input
                id="nickname-input"
                type="text"
                class="form__input nickname__input"
                name="name"
                autocomplete="off"
                required
              />
              <div class="form__hint"></div>
            </div>
          </div>
          <div class="modal__footer">
            <button type="button" class="modal__close">Отмена</button>
            <button type="submit" class="modal__ok">Продолжить</button>
          </div>
        </form>
      </div>
    `;

    this.connectBtn = this.container.querySelector('.chat__connect');
    this.chatContainer = this.container.querySelector('.chat__container');
    this.messagesContainer = this.container.querySelector(
      '.chat__messages-container',
    );
    this.messageForm = this.container.querySelector('.message__form');
    this.messageInput = this.container.querySelector('.message__input');
    this.userListEl = this.container.querySelector('.chat__userlist');

    this.modalEl = this.container.querySelector('.modal__form');
    this.modalBg = this.container.querySelector('.modal__background');
    this.modalCloseBtn = this.container.querySelector('.modal__close');
    this.nicknameForm = this.container.querySelector('.nickname__form');
    this.nicknameInput = this.container.querySelector('.nickname__input');
    this.hintEl = this.container.querySelector('.form__hint');

    this.nicknameInput.focus();
  }

  registerEvents() {
    this.connectBtn.addEventListener('click', () => {
      if (!this.user) {
        this.hintEl.textContent = '';
        this.modalEl.classList.add('active');
        this.nicknameInput.focus();
      }
    });

    this.modalCloseBtn.addEventListener('click', () => {
      this.modalEl.classList.remove('active');
    });

    this.modalBg.addEventListener('click', () => {
      this.modalEl.classList.remove('active');
    });

    document.addEventListener('keydown', this.handleKeyDown);

    this.nicknameForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.onEnterChatHandler();
    });

    this.messageForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.sendMessage();
    });

    window.addEventListener('beforeunload', this.handleUnload);
  }

  handleKeyDown(e) {
    if (e.key === 'Escape' && this.modalEl.classList.contains('active')) {
      this.modalEl.classList.remove('active');
    }
  }

  subscribeOnEvents() {
    this.websocket = new WebSocket(this.wsUrl);

    this.websocket.addEventListener('message', async (event) => {
      const raw =
        event.data instanceof Blob ? await event.data.text() : event.data;
      const data = JSON.parse(raw);

      if (Array.isArray(data)) {
        this.renderUsers(data);
        return;
      }

      if (data.type === 'send') {
        this.renderMessage(data);
      }
    });
  }

  async onEnterChatHandler() {
    const name = this.nicknameInput.value.trim();
    if (!name) return;

    this.hintEl.textContent = '';

    try {
      const result = await this.api.create({ name });
      if (!result.ok || !result.data || result.data.status !== 'ok') {
        this.hintEl.textContent =
          (result.data && result.data.message) ||
          'Этот псевдоним уже занят, выберите другой';
        return;
      }

      this.user = result.data.user;
      this.modalEl.classList.remove('active');
      this.connectBtn.classList.add('hidden');
      this.chatContainer.classList.remove('hidden');
      this.subscribeOnEvents();
      this.messageInput.focus();
    } catch (err) {
      this.hintEl.textContent = 'Не удалось подключиться к серверу';
    }
  }

  sendMessage() {
    const message = this.messageInput.value.trim();
    if (
      !message ||
      !this.user ||
      !this.websocket ||
      this.websocket.readyState !== WebSocket.OPEN
    ) {
      return;
    }

    const payload = {
      type: 'send',
      message,
      user: {
        id: this.user.id,
        name: this.user.name,
      },
    };

    this.websocket.send(JSON.stringify(payload));
    this.messageInput.value = '';
  }

  renderUsers(users) {
    this.userListEl.innerHTML = '';
    users.forEach((item) => {
      const isSelf = this.user && String(item.id) === String(this.user.id);
      const userEl = document.createElement('div');
      userEl.className = 'chat__user';
      userEl.textContent = isSelf ? 'You' : item.name;
      this.userListEl.appendChild(userEl);
    });
  }

  static formatTimestamp() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const date = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
    return `${time} ${date}`;
  }

  renderMessage(payload) {
    const isSelf =
      this.user && String(payload.user.id) === String(this.user.id);
    const msgEl = document.createElement('div');
    msgEl.className = isSelf
      ? 'message__container message__container-yourself'
      : 'message__container message__container-interlocutor';

    const headerEl = document.createElement('div');
    headerEl.className = 'message__header';
    const author = isSelf ? 'You' : payload.user.name;
    headerEl.textContent = `${author}, ${Chat.formatTimestamp()}`;

    const textEl = document.createElement('div');
    textEl.textContent = payload.message;

    msgEl.appendChild(headerEl);
    msgEl.appendChild(textEl);
    this.messagesContainer.appendChild(msgEl);
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }

  handleUnload() {
    if (
      this.user &&
      this.websocket &&
      this.websocket.readyState === WebSocket.OPEN
    ) {
      this.websocket.send(
        JSON.stringify({
          type: 'exit',
          user: {
            id: this.user.id,
            name: this.user.name,
          },
        }),
      );
    }
  }
}

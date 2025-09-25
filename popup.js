// Tab Manager - Popup UI Logic

class TabManagerUI {
  constructor() {
    this.currentTab = 'open-tabs';
    this.settings = {};
    this.openTabs = [];
    this.closedTabs = [];
    
    this.init();
  }

  async init() {
    this.setupEventListeners();
    await this.loadSettings();
    await this.loadTabs();
    this.updateUI();
  }

  setupEventListeners() {
    // Tab navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.switchTab(e.target.dataset.tab);
      });
    });

    // Quick actions
    document.getElementById('groupTabsBtn').addEventListener('click', () => this.groupTabs());
    document.getElementById('muteAllBtn').addEventListener('click', () => this.muteAllTabs());
    document.getElementById('closeInactiveBtn').addEventListener('click', () => this.closeInactiveTabs());

    // Refresh and clear buttons
    document.getElementById('refreshTabsBtn').addEventListener('click', () => this.refreshTabs());
    document.getElementById('clearClosedBtn').addEventListener('click', () => this.clearClosedTabs());

    // Settings
    document.getElementById('saveSettingsBtn').addEventListener('click', () => this.saveSettings());

    // Settings inputs
    const settingsInputs = [
      'enableAutoGroup', 'enableAutoMute', 'enableAutoClose', 
      'enableNotifications', 'autoMuteMinutes', 'autoCloseHours', 'autoDeleteHours'
    ];
    
    settingsInputs.forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        element.addEventListener('change', () => this.updateSettingsFromUI());
      }
    });
  }

  switchTab(tabName) {
    // Update navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update content
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');

    this.currentTab = tabName;

    // Load content if needed
    if (tabName === 'open-tabs') {
      this.loadTabs();
    } else if (tabName === 'closed-tabs') {
      this.loadClosedTabs();
    }
  }

  async loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
      this.settings = response || {};
      this.updateSettingsUI();
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  }

  updateSettingsUI() {
    const checkboxes = {
      enableAutoGroup: this.settings.enableAutoGroup ?? true,
      enableAutoMute: this.settings.enableAutoMute ?? true,
      enableAutoClose: this.settings.enableAutoClose ?? true,
      enableNotifications: this.settings.enableNotifications ?? true
    };

    Object.entries(checkboxes).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) element.checked = value;
    });

    const numberInputs = {
      autoMuteMinutes: this.settings.autoMuteMinutes ?? 30,
      autoCloseHours: this.settings.autoCloseHours ?? 2,
      autoDeleteHours: this.settings.autoDeleteHours ?? 5
    };

    Object.entries(numberInputs).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) element.value = value;
    });
  }

  updateSettingsFromUI() {
    this.settings = {
      enableAutoGroup: document.getElementById('enableAutoGroup').checked,
      enableAutoMute: document.getElementById('enableAutoMute').checked,
      enableAutoClose: document.getElementById('enableAutoClose').checked,
      enableNotifications: document.getElementById('enableNotifications').checked,
      autoMuteMinutes: parseInt(document.getElementById('autoMuteMinutes').value),
      autoCloseHours: parseInt(document.getElementById('autoCloseHours').value),
      autoDeleteHours: parseInt(document.getElementById('autoDeleteHours').value)
    };
  }

  async saveSettings() {
    try {
      this.updateSettingsFromUI();
      await chrome.runtime.sendMessage({ 
        action: 'updateSettings', 
        settings: this.settings 
      });
      
      this.showSaveStatus('Settings saved successfully!', 'success');
    } catch (error) {
      console.error('Error saving settings:', error);
      this.showSaveStatus('Error saving settings', 'error');
    }
  }

  showSaveStatus(message, type) {
    const statusElement = document.getElementById('saveStatus');
    statusElement.textContent = message;
    statusElement.className = `save-status ${type}`;
    
    setTimeout(() => {
      statusElement.textContent = '';
      statusElement.className = 'save-status';
    }, 3000);
  }

  async loadTabs() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getOpenTabs' });
      this.openTabs = response.tabs || [];
      this.updateOpenTabsList();
    } catch (error) {
      console.error('Error loading tabs:', error);
    }
  }

  async loadClosedTabs() {
    try {
      const closedTabs = await chrome.runtime.sendMessage({ action: 'getClosedTabs' });
      this.closedTabs = closedTabs || [];
      this.updateClosedTabsList();
    } catch (error) {
      console.error('Error loading closed tabs:', error);
    }
  }

  updateOpenTabsList() {
    const container = document.getElementById('openTabsList');
    const countElement = document.getElementById('openTabCount');
    
    countElement.textContent = this.openTabs.length;

    if (this.openTabs.length === 0) {
      container.innerHTML = '<div class="empty-state">No open tabs</div>';
      return;
    }

    container.innerHTML = this.openTabs.map(tab => this.createTabItem(tab, 'open')).join('');
    
    // Add event listeners to tab action buttons
    container.querySelectorAll('.tab-action-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.dataset.action;
        const tabId = parseInt(btn.dataset.tabId);
        this.handleTabAction(action, tabId, tab);
      });
    });

    // Add click listeners to tab items
    container.querySelectorAll('.tab-item').forEach(item => {
      item.addEventListener('click', () => {
        const tabId = parseInt(item.dataset.tabId);
        this.switchToTab(tabId);
      });
    });
  }

  updateClosedTabsList() {
    const container = document.getElementById('closedTabsList');
    const countElement = document.getElementById('closedTabCount');
    
    countElement.textContent = this.closedTabs.length;

    if (this.closedTabs.length === 0) {
      container.innerHTML = '<div class="empty-state">No recently closed tabs</div>';
      return;
    }

    container.innerHTML = this.closedTabs.map(tab => this.createTabItem(tab, 'closed')).join('');
    
    // Add event listeners to restore buttons
    container.querySelectorAll('.tab-action-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (btn.dataset.action === 'restore') {
          const tabIndex = parseInt(btn.dataset.tabIndex);
          this.restoreTab(this.closedTabs[tabIndex]);
        }
      });
    });
  }

  createTabItem(tab, type) {
    const isOpen = type === 'open';
    const favicon = tab.favIconUrl || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="%23dadce0"/></svg>';
    
    const groupInfo = tab.groupId ? this.getGroupInfo(tab.groupId) : null;
    const mutedInfo = tab.mutedInfo ? (tab.mutedInfo.muted ? 'muted' : '') : '';
    
    const actions = isOpen ? `
      <button class="tab-action-btn ${mutedInfo}" data-action="mute" data-tab-id="${tab.id}" title="${mutedInfo ? 'Unmute' : 'Mute'}">
        ${mutedInfo ? '🔊' : '🔇'}
      </button>
      <button class="tab-action-btn close" data-action="close" data-tab-id="${tab.id}" title="Close">
        ✕
      </button>
    ` : `
      <button class="tab-action-btn restore" data-action="restore" data-tab-index="${this.closedTabs.indexOf(tab)}" title="Restore">
        ↻
      </button>
    `;

    const groupDisplay = groupInfo ? `
      <div class="tab-group">
        <div class="group-color ${groupInfo.color}"></div>
        <span>${groupInfo.title}</span>
      </div>
    ` : '';

    const timeInfo = !isOpen && tab.closedAt ? `
      <div class="tab-url">${this.formatTimeAgo(tab.closedAt)}</div>
    ` : `
      <div class="tab-url">${this.shortenUrl(tab.url || '')}</div>
    `;

    return `
      <div class="tab-item" data-tab-id="${tab.id || ''}">
        <img class="tab-favicon" src="${favicon}" alt="" onerror="this.style.display='none'">
        <div class="tab-info">
          <div class="tab-title">${this.escapeHtml(tab.title || 'Untitled')}</div>
          ${timeInfo}
          ${groupDisplay}
        </div>
        <div class="tab-actions">
          ${actions}
        </div>
      </div>
    `;
  }

  getGroupInfo(groupId) {
    // This would need to be populated with actual group data
    // For now, return a placeholder
    return { title: 'Group', color: 'blue' };
  }

  shortenUrl(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      return url.length > 40 ? url.substring(0, 40) + '...' : url;
    }
  }

  formatTimeAgo(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  async handleTabAction(action, tabId, tab) {
    try {
      switch (action) {
        case 'mute':
          await chrome.runtime.sendMessage({ action: 'muteTab', tabId });
          break;
        case 'close':
          await chrome.runtime.sendMessage({ action: 'closeTab', tabId });
          break;
      }
      
      // Refresh the tab list
      setTimeout(() => this.refreshTabs(), 100);
    } catch (error) {
      console.error('Error handling tab action:', error);
    }
  }

  async switchToTab(tabId) {
    try {
      await chrome.tabs.update(tabId, { active: true });
      window.close(); // Close popup
    } catch (error) {
      console.error('Error switching to tab:', error);
    }
  }

  async restoreTab(tabInfo) {
    try {
      await chrome.runtime.sendMessage({ action: 'restoreTab', tabInfo });
      
      // Refresh both tab lists
      await this.loadTabs();
      await this.loadClosedTabs();
    } catch (error) {
      console.error('Error restoring tab:', error);
    }
  }

  async groupTabs() {
    try {
      await chrome.runtime.sendMessage({ action: 'groupTabs' });
      setTimeout(() => this.refreshTabs(), 500);
    } catch (error) {
      console.error('Error grouping tabs:', error);
    }
  }

  async muteAllTabs() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getOpenTabs' });
      const tabs = response.tabs || [];
      for (const tab of tabs) {
        if (!tab.active && !tab.mutedInfo?.muted) {
          await chrome.runtime.sendMessage({ action: 'muteTab', tabId: tab.id });
        }
      }
      setTimeout(() => this.refreshTabs(), 200);
    } catch (error) {
      console.error('Error muting all tabs:', error);
    }
  }

  async closeInactiveTabs() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getOpenTabs' });
      const tabs = response.tabs || [];
      for (const tab of tabs) {
        if (!tab.active && !tab.pinned) {
          await chrome.runtime.sendMessage({ action: 'closeTab', tabId: tab.id });
        }
      }
      setTimeout(() => this.refreshTabs(), 200);
    } catch (error) {
      console.error('Error closing inactive tabs:', error);
    }
  }

  async refreshTabs() {
    await this.loadTabs();
    if (this.currentTab === 'closed-tabs') {
      await this.loadClosedTabs();
    }
  }

  async clearClosedTabs() {
    try {
      await chrome.storage.local.set({ closedTabs: [] });
      this.closedTabs = [];
      this.updateClosedTabsList();
    } catch (error) {
      console.error('Error clearing closed tabs:', error);
    }
  }

  updateUI() {
    // Update any dynamic UI elements
    this.updateOpenTabsList();
    if (this.currentTab === 'closed-tabs') {
      this.updateClosedTabsList();
    }
  }
}

// Initialize the UI when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new TabManagerUI();
});
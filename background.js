// Chrome Extension Tab Manager - Background Service Worker
// Handles tab monitoring, auto-grouping, auto-muting, and auto-closing

class TabManager {
  constructor() {
    this.settings = {
      autoMuteMinutes: 30,
      autoCloseHours: 2,
      autoDeleteHours: 5,
      enableAutoGroup: true,
      enableAutoMute: true,
      enableAutoClose: true,
      enableNotifications: true
    };
    this.closedTabs = [];
    this.tabActivityMap = new Map();
    this.domainGroups = new Map(); // windowId_domain -> groupId
    
    this.init();
  }

  async init() {
    // Load settings from storage
    await this.loadSettings();
    
    // Set up event listeners
    this.setupEventListeners();
    
    // Set up periodic cleanup alarms
    this.setupAlarms();
    
    // Initial tab grouping
    this.groupExistingTabs();
  }

  async loadSettings() {
    const stored = await chrome.storage.sync.get('tabManagerSettings');
    if (stored.tabManagerSettings) {
      this.settings = { ...this.settings, ...stored.tabManagerSettings };
    }
    
    const storedTabs = await chrome.storage.local.get('closedTabs');
    if (storedTabs.closedTabs) {
      this.closedTabs = storedTabs.closedTabs;
    }
  }

  async saveSettings() {
    await chrome.storage.sync.set({ tabManagerSettings: this.settings });
  }

  async saveClosedTabs() {
    await chrome.storage.local.set({ closedTabs: this.closedTabs });
  }

  setupEventListeners() {
    // Tab creation and updates
    chrome.tabs.onCreated.addListener((tab) => this.onTabCreated(tab));
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => this.onTabUpdated(tabId, changeInfo, tab));
    chrome.tabs.onActivated.addListener((activeInfo) => this.onTabActivated(activeInfo));
    chrome.tabs.onRemoved.addListener((tabId, removeInfo) => this.onTabRemoved(tabId, removeInfo));
    
    // Alarm events for periodic tasks
    chrome.alarms.onAlarm.addListener((alarm) => this.onAlarm(alarm));
    
    // Extension install/startup
    chrome.runtime.onStartup.addListener(() => this.onStartup());
    chrome.runtime.onInstalled.addListener(() => this.onInstalled());
  }

  setupAlarms() {
    // Check inactive tabs every minute
    chrome.alarms.create('checkInactiveTabs', { periodInMinutes: 1 });
    
    // Clean up old closed tabs every hour
    chrome.alarms.create('cleanupClosedTabs', { periodInMinutes: 60 });
  }

  async onTabCreated(tab) {
    this.trackTabActivity(tab.id);
    
    if (this.settings.enableAutoGroup && tab.url && !tab.url.startsWith('chrome://')) {
      await this.autoGroupTab(tab);
    }
  }

  async onTabUpdated(tabId, changeInfo, tab) {
    if (changeInfo.url) {
      this.trackTabActivity(tabId);
      
      if (this.settings.enableAutoGroup && !tab.url.startsWith('chrome://')) {
        await this.autoGroupTab(tab);
      }
    }
  }

  onTabActivated(activeInfo) {
    this.trackTabActivity(activeInfo.tabId);
  }

  async onTabRemoved(tabId, removeInfo) {
    if (!removeInfo.isWindowClosing) {
      // Get full tab info before it's removed
      const activityInfo = this.tabActivityMap.get(tabId);
      if (activityInfo && activityInfo.tabData) {
        this.addToClosedTabs({
          id: tabId,
          title: activityInfo.tabData.title,
          url: activityInfo.tabData.url,
          favIconUrl: activityInfo.tabData.favIconUrl,
          closedAt: Date.now()
        });
      }
    }
    this.tabActivityMap.delete(tabId);
  }

  async trackTabActivity(tabId) {
    try {
      const tab = await chrome.tabs.get(tabId);
      this.tabActivityMap.set(tabId, {
        id: tabId,
        lastActive: Date.now(),
        tabData: {
          title: tab.title,
          url: tab.url,
          favIconUrl: tab.favIconUrl
        }
      });
    } catch (error) {
      // Tab might be closed, just track basic activity
      this.tabActivityMap.set(tabId, {
        id: tabId,
        lastActive: Date.now()
      });
    }
  }

  async autoGroupTab(tab) {
    try {
      const domain = new URL(tab.url).hostname;
      const groupColor = this.getGroupColorForDomain(domain);
      const groupKey = `${tab.windowId}_${domain}`;
      
      // Check if there's already a group for this domain in this window
      let existingGroupId = this.domainGroups.get(groupKey);
      
      if (!existingGroupId) {
        // Create new group
        const group = await chrome.tabGroups.update(
          await chrome.tabs.group({ tabIds: [tab.id] }),
          {
            title: domain,
            color: groupColor
          }
        );
        existingGroupId = group.id;
        this.domainGroups.set(groupKey, existingGroupId);
      } else {
        // Add tab to existing group
        try {
          await chrome.tabs.group({ tabIds: [tab.id], groupId: existingGroupId });
        } catch (error) {
          // Group might not exist anymore, create new one
          const group = await chrome.tabGroups.update(
            await chrome.tabs.group({ tabIds: [tab.id] }),
            {
              title: domain,
              color: groupColor
            }
          );
          this.domainGroups.set(groupKey, group.id);
        }
      }
    } catch (error) {
      console.error('Error auto-grouping tab:', error);
    }
  }

  getGroupColorForDomain(domain) {
    const colors = ['blue', 'red', 'yellow', 'green', 'pink', 'purple', 'cyan', 'grey'];
    const hash = Array.from(domain).reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  }

  async groupExistingTabs() {
    if (!this.settings.enableAutoGroup) return;
    
    try {
      const tabs = await chrome.tabs.query({});
      const windowDomainTabs = new Map(); // windowId_domain -> [tabs]
      
      // Group tabs by window and domain
      tabs.forEach(tab => {
        if (tab.url && !tab.url.startsWith('chrome://')) {
          try {
            const domain = new URL(tab.url).hostname;
            const key = `${tab.windowId}_${domain}`;
            if (!windowDomainTabs.has(key)) {
              windowDomainTabs.set(key, []);
            }
            windowDomainTabs.get(key).push(tab);
          } catch (error) {
            // Invalid URL, skip
          }
        }
      });
      
      // Create groups for domains with multiple tabs
      for (const [key, domainTabList] of windowDomainTabs) {
        if (domainTabList.length > 1) {
          try {
            const domain = key.split('_').slice(1).join('_'); // Remove windowId prefix
            const tabIds = domainTabList.map(tab => tab.id);
            const group = await chrome.tabGroups.update(
              await chrome.tabs.group({ tabIds }),
              {
                title: domain,
                color: this.getGroupColorForDomain(domain)
              }
            );
            this.domainGroups.set(key, group.id);
          } catch (error) {
            console.error('Error grouping existing tabs for key:', key, error);
          }
        }
      }
    } catch (error) {
      console.error('Error grouping existing tabs:', error);
    }
  }

  async onAlarm(alarm) {
    switch (alarm.name) {
      case 'checkInactiveTabs':
        await this.checkInactiveTabs();
        break;
      case 'cleanupClosedTabs':
        await this.cleanupOldClosedTabs();
        break;
    }
  }

  async checkInactiveTabs() {
    if (!this.settings.enableAutoMute && !this.settings.enableAutoClose) return;
    
    try {
      const tabs = await chrome.tabs.query({});
      const now = Date.now();
      const muteThreshold = this.settings.autoMuteMinutes * 60 * 1000;
      const closeThreshold = this.settings.autoCloseHours * 60 * 60 * 1000;
      
      for (const tab of tabs) {
        const activity = this.tabActivityMap.get(tab.id);
        if (!activity || tab.active) continue;
        
        const inactiveTime = now - activity.lastActive;
        
        // Auto-mute inactive tabs
        if (this.settings.enableAutoMute && !tab.mutedInfo.muted && inactiveTime > muteThreshold) {
          await this.muteTab(tab.id);
          if (this.settings.enableNotifications) {
            this.showNotification('Tab Muted', `Muted inactive tab: ${tab.title}`);
          }
        }
        
        // Auto-close inactive tabs
        if (this.settings.enableAutoClose && inactiveTime > closeThreshold && !tab.pinned) {
          await this.closeTab(tab.id, tab);
          if (this.settings.enableNotifications) {
            this.showNotification('Tab Closed', `Closed inactive tab: ${tab.title}`);
          }
        }
      }
    } catch (error) {
      console.error('Error checking inactive tabs:', error);
    }
  }

  async muteTab(tabId) {
    try {
      await chrome.tabs.update(tabId, { muted: true });
    } catch (error) {
      console.error('Error muting tab:', error);
    }
  }

  async closeTab(tabId, tab) {
    try {
      this.addToClosedTabs({
        id: tabId,
        title: tab.title,
        url: tab.url,
        favIconUrl: tab.favIconUrl,
        closedAt: Date.now()
      });
      await chrome.tabs.remove(tabId);
    } catch (error) {
      console.error('Error closing tab:', error);
    }
  }

  addToClosedTabs(tabInfo) {
    this.closedTabs.unshift({
      ...tabInfo,
      closedAt: Date.now()
    });
    
    // Keep only last 50 closed tabs
    if (this.closedTabs.length > 50) {
      this.closedTabs = this.closedTabs.slice(0, 50);
    }
    
    this.saveClosedTabs();
  }

  async cleanupOldClosedTabs() {
    const deleteThreshold = this.settings.autoDeleteHours * 60 * 60 * 1000;
    const now = Date.now();
    
    this.closedTabs = this.closedTabs.filter(tab => 
      (now - tab.closedAt) < deleteThreshold
    );
    
    await this.saveClosedTabs();
  }

  showNotification(title, message) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.svg',
      title: title,
      message: message
    });
  }

  async restoreTab(tabInfo) {
    try {
      const tab = await chrome.tabs.create({
        url: tabInfo.url,
        active: false
      });
      
      // Remove from closed tabs list
      this.closedTabs = this.closedTabs.filter(t => t !== tabInfo);
      await this.saveClosedTabs();
      
      return tab;
    } catch (error) {
      console.error('Error restoring tab:', error);
      return null;
    }
  }

  onStartup() {
    this.init();
  }

  onInstalled() {
    this.init();
  }
}

// Initialize the tab manager
const tabManager = new TabManager();

// Message handling for popup communication
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'getSettings':
      sendResponse(tabManager.settings);
      break;
      
    case 'updateSettings':
      tabManager.settings = { ...tabManager.settings, ...request.settings };
      tabManager.saveSettings();
      sendResponse({ success: true });
      break;
      
    case 'getClosedTabs':
      sendResponse(tabManager.closedTabs);
      break;
      
    case 'restoreTab':
      tabManager.restoreTab(request.tabInfo).then(tab => {
        sendResponse({ success: !!tab, tab });
      });
      return true; // Will respond asynchronously
      
    case 'muteTab':
      tabManager.muteTab(request.tabId).then(() => {
        sendResponse({ success: true });
      });
      return true;
      
    case 'closeTab':
      chrome.tabs.get(request.tabId).then(tab => {
        tabManager.closeTab(request.tabId, tab).then(() => {
          sendResponse({ success: true });
        });
      });
      return true;
      
    case 'groupTabs':
      tabManager.groupExistingTabs().then(() => {
        sendResponse({ success: true });
      });
      return true;
      
    case 'getOpenTabs':
      chrome.tabs.query({}).then(tabs => {
        sendResponse({ tabs });
      });
      return true;
  }
});
// Tab Manager - Options Page Logic

class OptionsManager {
  constructor() {
    this.settings = {
      enableAutoGroup: true,
      enableAutoMute: true,
      enableAutoClose: true,
      enableNotifications: true,
      autoMuteMinutes: 30,
      autoCloseHours: 2,
      autoDeleteHours: 5
    };
    
    this.init();
  }

  async init() {
    await this.loadSettings();
    this.setupEventListeners();
    this.updateUI();
  }

  async loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
      if (response) {
        this.settings = { ...this.settings, ...response };
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  }

  setupEventListeners() {
    // Save button
    document.getElementById('saveSettingsBtn').addEventListener('click', () => {
      this.saveSettings();
    });

    // Reset button
    document.getElementById('resetSettingsBtn').addEventListener('click', () => {
      this.resetSettings();
    });

    // Clear data button
    document.getElementById('clearDataBtn').addEventListener('click', () => {
      this.clearAllData();
    });

    // Auto-save on change
    const inputs = document.querySelectorAll('input');
    inputs.forEach(input => {
      input.addEventListener('change', () => {
        this.updateSettingsFromUI();
        this.autoSave();
      });
    });

    // Support link
    document.getElementById('supportLink').addEventListener('click', (e) => {
      e.preventDefault();
      this.openSupportPage();
    });
  }

  updateUI() {
    // Update checkboxes
    document.getElementById('enableAutoGroup').checked = this.settings.enableAutoGroup;
    document.getElementById('enableAutoMute').checked = this.settings.enableAutoMute;
    document.getElementById('enableAutoClose').checked = this.settings.enableAutoClose;
    document.getElementById('enableNotifications').checked = this.settings.enableNotifications;

    // Update number inputs
    document.getElementById('autoMuteMinutes').value = this.settings.autoMuteMinutes;
    document.getElementById('autoCloseHours').value = this.settings.autoCloseHours;
    document.getElementById('autoDeleteHours').value = this.settings.autoDeleteHours;
  }

  updateSettingsFromUI() {
    this.settings = {
      enableAutoGroup: document.getElementById('enableAutoGroup').checked,
      enableAutoMute: document.getElementById('enableAutoMute').checked,
      enableAutoClose: document.getElementById('enableAutoClose').checked,
      enableNotifications: document.getElementById('enableNotifications').checked,
      autoMuteMinutes: parseInt(document.getElementById('autoMuteMinutes').value) || 30,
      autoCloseHours: parseInt(document.getElementById('autoCloseHours').value) || 2,
      autoDeleteHours: parseInt(document.getElementById('autoDeleteHours').value) || 5
    };
  }

  async saveSettings() {
    try {
      this.updateSettingsFromUI();
      
      // Validate settings
      if (!this.validateSettings()) {
        return;
      }

      await chrome.runtime.sendMessage({
        action: 'updateSettings',
        settings: this.settings
      });

      this.showSaveStatus('Settings saved successfully!', 'success');
      
      // Add success animation
      const saveBtn = document.getElementById('saveSettingsBtn');
      saveBtn.classList.add('success');
      setTimeout(() => saveBtn.classList.remove('success'), 300);
      
    } catch (error) {
      console.error('Error saving settings:', error);
      this.showSaveStatus('Error saving settings. Please try again.', 'error');
    }
  }

  async autoSave() {
    try {
      this.updateSettingsFromUI();
      
      if (this.validateSettings()) {
        await chrome.runtime.sendMessage({
          action: 'updateSettings',
          settings: this.settings
        });
      }
    } catch (error) {
      console.error('Error auto-saving settings:', error);
    }
  }

  validateSettings() {
    const { autoMuteMinutes, autoCloseHours, autoDeleteHours } = this.settings;
    
    if (autoMuteMinutes < 1 || autoMuteMinutes > 480) {
      this.showSaveStatus('Auto-mute time must be between 1 and 480 minutes', 'error');
      return false;
    }
    
    if (autoCloseHours < 1 || autoCloseHours > 24) {
      this.showSaveStatus('Auto-close time must be between 1 and 24 hours', 'error');
      return false;
    }
    
    if (autoDeleteHours < 1 || autoDeleteHours > 168) {
      this.showSaveStatus('Auto-delete time must be between 1 and 168 hours (7 days)', 'error');
      return false;
    }
    
    return true;
  }

  async resetSettings() {
    if (!confirm('Are you sure you want to reset all settings to their default values?')) {
      return;
    }

    try {
      // Reset to default settings
      this.settings = {
        enableAutoGroup: true,
        enableAutoMute: true,
        enableAutoClose: true,
        enableNotifications: true,
        autoMuteMinutes: 30,
        autoCloseHours: 2,
        autoDeleteHours: 5
      };

      await chrome.runtime.sendMessage({
        action: 'updateSettings',
        settings: this.settings
      });

      this.updateUI();
      this.showSaveStatus('Settings reset to defaults', 'success');
      
    } catch (error) {
      console.error('Error resetting settings:', error);
      this.showSaveStatus('Error resetting settings', 'error');
    }
  }

  async clearAllData() {
    const confirmMessage = 'Are you sure you want to clear ALL data? This will:\n\n' +
                          '• Reset all settings to defaults\n' +
                          '• Clear all closed tab history\n' +
                          '• Remove all stored preferences\n\n' +
                          'This action cannot be undone.';
    
    if (!confirm(confirmMessage)) {
      return;
    }

    try {
      // Clear storage
      await chrome.storage.local.clear();
      await chrome.storage.sync.clear();

      // Reset settings
      await this.resetSettings();

      this.showSaveStatus('All data cleared successfully', 'success');
      
    } catch (error) {
      console.error('Error clearing data:', error);
      this.showSaveStatus('Error clearing data', 'error');
    }
  }

  showSaveStatus(message, type) {
    const statusElement = document.getElementById('saveStatus');
    statusElement.textContent = message;
    statusElement.className = `save-status ${type}`;

    // Auto-hide after 5 seconds
    setTimeout(() => {
      statusElement.textContent = '';
      statusElement.className = 'save-status';
    }, 5000);
  }

  openSupportPage() {
    // Create a simple support info popup
    const supportInfo = `
Tab Manager Support

For help with the extension, you can:

1. Check the extension popup for current tab status
2. Adjust settings in this options page
3. Use the quick actions in the popup
4. View recently closed tabs for restoration

Common Issues:
• Extension not working: Try disabling and re-enabling
• Tabs not grouping: Ensure auto-group is enabled
• Notifications not showing: Check browser notification settings

Version: 1.0.0
    `;
    
    alert(supportInfo);
  }
}

// Initialize options manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new OptionsManager();
});

// Handle extension context invalidation
chrome.runtime.onConnect.addListener(() => {
  // Extension context is valid
});

// Add keyboard shortcuts
document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + S to save
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    document.getElementById('saveSettingsBtn').click();
  }
  
  // Escape to close (if opened in popup)
  if (e.key === 'Escape') {
    window.close();
  }
});
# Tab Manager / Cleaner Chrome Extension

A comprehensive Chrome extension for intelligent tab management with auto-grouping, muting, closing, and restoration features.

## Features

- **Auto-group tabs** by domain or website category
- **Auto-mute inactive tabs** after configurable minutes
- **Auto-close inactive tabs** after configurable hours
- **Temporary session storage** for recently closed tabs
- **Quick restore** functionality for recently closed tabs
- **Auto-delete** closed tab history after configurable time
- **User-friendly popup UI** with tab management controls
- **Settings panel** to configure all timers and preferences
- **Chrome notifications** for tab actions
- **Modern JavaScript (ES6+)** with Chrome Manifest V3

## Installation

### For Development/Testing:

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top right
3. Click "Load unpacked" and select the extension folder
4. The extension will appear in your toolbar

### File Structure:
```
tab-manager-extension/
├── manifest.json          # Extension configuration
├── background.js          # Service worker for background tasks
├── popup.html            # Main popup interface
├── popup.css             # Popup styling
├── popup.js              # Popup functionality
├── options.html          # Settings page
├── options.css           # Settings styling
├── options.js            # Settings functionality
├── icons/                # Extension icons
│   ├── icon16.svg
│   ├── icon32.svg
│   ├── icon48.svg
│   └── icon128.svg
└── README.md             # This file
```

## Usage

1. **Click the extension icon** to open the popup
2. **View open tabs** and manage them with mute/close buttons
3. **Access recently closed tabs** for quick restoration
4. **Configure settings** via the settings tab or options page
5. **Use quick actions** for bulk operations (group all, mute all, etc.)

## Settings

- **Auto-group tabs**: Automatically group tabs by domain
- **Auto-mute inactive tabs**: Mute tabs after X minutes of inactivity
- **Auto-close inactive tabs**: Close tabs after X hours of inactivity  
- **Notifications**: Show notifications for automated actions
- **History cleanup**: Auto-delete closed tab history after X hours

## Permissions

The extension requires these permissions:
- `tabs`: To manage and monitor tabs
- `tabGroups`: To create and manage tab groups
- `storage`: To save settings and closed tab history
- `alarms`: For periodic cleanup and monitoring
- `notifications`: To show action notifications
- `activeTab`: To access current tab information

## Development

This extension is built with:
- Chrome Manifest V3
- Vanilla JavaScript (ES6+)
- Chrome Extensions APIs
- Modern CSS with responsive design

## Debugging

1. Check the extension's background script in `chrome://extensions/`
2. Right-click the extension icon → "Inspect popup"
3. View console logs for errors
4. Test with different tab scenarios

## Version History

- **v1.0.0**: Initial release with all core features# chrome-extention-TabTamerX

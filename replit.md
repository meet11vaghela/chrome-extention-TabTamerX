# Tab Manager Chrome Extension

## Overview

This is a comprehensive Chrome extension for intelligent tab management with features like auto-grouping, auto-muting, auto-closing, and tab restoration. The extension helps users organize their browsing experience by automatically managing tabs based on configurable time-based rules and domain grouping. It provides a modern popup interface for manual tab management and a settings page for customizing automatic behaviors.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Popup Interface**: Implemented using vanilla HTML/CSS/JS with a tabbed interface for managing open tabs, recently closed tabs, and settings
- **Options Page**: Dedicated settings page with toggle switches and numeric inputs for configuring auto-management features
- **Modern UI Design**: Uses CSS Grid/Flexbox with a clean, Chrome-native design language and responsive components

### Extension Architecture
- **Manifest V3 Service Worker**: Background script (`background.js`) handles all persistent functionality including tab monitoring, auto-grouping, and cleanup operations
- **Tab Manager Class**: Object-oriented design with a centralized TabManager class that manages all tab operations and state
- **Event-Driven Architecture**: Uses Chrome extension APIs for tab events, alarms for periodic tasks, and message passing between components

### Data Management
- **Chrome Storage API**: Uses both sync storage for user settings (cross-device) and local storage for temporary data like closed tabs
- **In-Memory State**: Maintains maps for tab activity tracking and domain group associations
- **Automatic Cleanup**: Implements time-based cleanup using Chrome alarms API for managing closed tab history

### Tab Management Features
- **Auto-Grouping**: Groups tabs by domain automatically using Chrome's tabGroups API
- **Auto-Muting**: Tracks tab activity and mutes inactive tabs after configurable time periods
- **Auto-Closing**: Automatically closes tabs that have been inactive for specified hours
- **Tab Restoration**: Maintains a temporary cache of recently closed tabs for quick restoration

### Configuration System
- **Settings Persistence**: User preferences stored in Chrome sync storage with fallback defaults
- **Real-time Updates**: Settings changes immediately affect background operations without requiring restarts
- **Validation**: Input validation for time settings with reasonable min/max limits

## External Dependencies

### Chrome Extension APIs
- **chrome.tabs**: Core tab management operations (query, update, remove, create)
- **chrome.tabGroups**: Tab grouping functionality for organizing related tabs
- **chrome.storage**: Persistent storage for user settings and temporary data
- **chrome.alarms**: Scheduled tasks for periodic cleanup and auto-management
- **chrome.notifications**: User notifications for tab actions and status updates

### Web Standards
- **ES6+ JavaScript**: Modern JavaScript features including classes, async/await, and modules
- **CSS3**: Modern CSS with Grid, Flexbox, and CSS custom properties
- **HTML5**: Semantic HTML structure with accessibility considerations

### No External Libraries
The extension is built entirely with vanilla web technologies and Chrome APIs, avoiding external dependencies for better performance and security.
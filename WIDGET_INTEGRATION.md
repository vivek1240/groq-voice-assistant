# Pax Voice AI - Widget Integration Guide

Add AI voice assistant capabilities to your website in under 2 minutes.

---

## Quick Start

Add this single line before your closing `</body>` tag:

```html
<script src="https://groq-voice-frontend-production.up.railway.app/widget.js"></script>
```

A floating microphone button will appear. Click to start talking. That's it!

---

## Configuration

Customize the widget with data attributes:

```html
<script 
  src="https://groq-voice-frontend-production.up.railway.app/widget.js"
  data-position="bottom-right"
  data-button-color="#0ea5e9"
  data-button-size="60"
></script>
```

### Options

| Attribute | Default | Values |
|-----------|---------|--------|
| `data-position` | `bottom-right` | `top-right`, `top-left`, `bottom-right`, `bottom-left` |
| `data-button-color` | `#0ea5e9` | Any hex color |
| `data-button-size` | `60` | Size in pixels |
| `data-z-index` | `9999` | CSS z-index value |

---

## JavaScript API

Control the widget programmatically:

```javascript
// Open the voice assistant
PaxVoiceWidget.open();

// Close the voice assistant
PaxVoiceWidget.close();

// Toggle open/close
PaxVoiceWidget.toggle();

// Check if currently open
if (PaxVoiceWidget.isOpen()) {
  console.log('Widget is open');
}
```

---

## Events

Listen for widget events:

```javascript
window.addEventListener('paxVoiceWidget', (event) => {
  const { event: eventName, data } = event.detail;
  
  switch (eventName) {
    case 'ready':
      console.log('Widget loaded');
      break;
    case 'connected':
      console.log('Call started');
      break;
    case 'disconnected':
      console.log('Call ended');
      break;
    case 'error':
      console.log('Error:', data.message);
      break;
  }
});
```

---

## Examples

### Basic Integration

```html
<!DOCTYPE html>
<html>
<head>
  <title>My Website</title>
</head>
<body>
  <h1>Welcome to My Website</h1>
  
  <!-- Voice AI Widget -->
  <script src="https://groq-voice-frontend-production.up.railway.app/widget.js"></script>
</body>
</html>
```

### Custom Button

Use your own button to trigger the voice assistant:

```html
<button onclick="PaxVoiceWidget.open()">
  🎙️ Talk to AI Assistant
</button>

<script src="https://groq-voice-frontend-production.up.railway.app/widget.js"></script>

<style>
  /* Hide default floating button */
  .pax-voice-widget-button { display: none !important; }
</style>
```

### Top-Right with Custom Color

```html
<script 
  src="https://groq-voice-frontend-production.up.railway.app/widget.js"
  data-position="top-right"
  data-button-color="#8B5CF6"
></script>
```

---

## Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+
- Mobile browsers (iOS Safari, Chrome for Android)

---

## Requirements

- HTTPS website (required for microphone access)
- User must grant microphone permission

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Button not appearing | Check browser console for errors. Ensure script URL is correct. |
| Microphone not working | Ensure your site uses HTTPS. Check browser permissions. |
| Widget blocked | Some ad blockers may interfere. Ask users to whitelist your domain. |
| Z-index conflicts | Adjust with `data-z-index="10000"` |

---

## Support

For integration support, contact: [your-support-email]

---

*Powered by Pax Voice AI*

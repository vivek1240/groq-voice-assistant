/**
 * Pax Voice AI - Embeddable Widget
 * 
 * Usage:
 * <script 
 *   src="https://your-domain.com/widget.js"
 *   data-position="bottom-right"
 *   data-theme="dark"
 *   data-button-color="#0ea5e9"
 * ></script>
 */

(function() {
  'use strict';

  // Prevent multiple initializations
  if (window.PaxVoiceWidget) {
    console.warn('Pax Voice Widget already initialized');
    return;
  }

  // Get configuration from script tag
  const scriptTag = document.currentScript;
  const config = {
    position: scriptTag?.getAttribute('data-position') || 'bottom-right',
    theme: scriptTag?.getAttribute('data-theme') || 'dark',
    buttonColor: scriptTag?.getAttribute('data-button-color') || '#0ea5e9',
    buttonSize: scriptTag?.getAttribute('data-button-size') || '60',
    zIndex: scriptTag?.getAttribute('data-z-index') || '9999',
    // Get the base URL from the script source
    baseUrl: scriptTag?.src ? new URL(scriptTag.src).origin : window.location.origin,
  };

  // Styles
  const styles = `
    .pax-voice-widget-button {
      position: fixed;
      width: ${config.buttonSize}px;
      height: ${config.buttonSize}px;
      border-radius: 50%;
      background: linear-gradient(135deg, ${config.buttonColor}, #3b82f6);
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
      z-index: ${config.zIndex};
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .pax-voice-widget-button:hover {
      transform: scale(1.1);
      box-shadow: 0 6px 25px rgba(0, 0, 0, 0.4);
    }

    .pax-voice-widget-button:active {
      transform: scale(0.95);
    }

    .pax-voice-widget-button svg {
      width: 28px;
      height: 28px;
      fill: white;
    }

    .pax-voice-widget-button.pax-active {
      background: linear-gradient(135deg, #22c55e, #16a34a);
    }

    .pax-voice-widget-button.pax-active svg {
      animation: pax-pulse 1s ease-in-out infinite;
    }

    @keyframes pax-pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.1); }
    }

    /* Position classes */
    .pax-voice-widget-button.pax-bottom-right {
      bottom: 20px;
      right: 20px;
    }

    .pax-voice-widget-button.pax-bottom-left {
      bottom: 20px;
      left: 20px;
    }

    .pax-voice-widget-button.pax-top-right {
      top: 20px;
      right: 20px;
    }

    .pax-voice-widget-button.pax-top-left {
      top: 20px;
      left: 20px;
    }

    /* Modal */
    .pax-voice-widget-modal {
      position: fixed;
      z-index: ${parseInt(config.zIndex) + 1};
      background: rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(4px);
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.3s ease, visibility 0.3s ease;
    }

    .pax-voice-widget-modal.pax-open {
      opacity: 1;
      visibility: visible;
    }

    .pax-voice-widget-modal.pax-bottom-right {
      bottom: 90px;
      right: 20px;
    }

    .pax-voice-widget-modal.pax-bottom-left {
      bottom: 90px;
      left: 20px;
    }

    .pax-voice-widget-modal.pax-top-right {
      top: 90px;
      right: 20px;
    }

    .pax-voice-widget-modal.pax-top-left {
      top: 90px;
      left: 20px;
    }

    .pax-voice-widget-iframe-container {
      width: 360px;
      height: 400px;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.4);
      background: #1e293b;
    }

    .pax-voice-widget-iframe {
      width: 100%;
      height: 100%;
      border: none;
    }

    .pax-voice-widget-close {
      position: absolute;
      top: -12px;
      right: -12px;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: #ef4444;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
      transition: transform 0.2s ease;
    }

    .pax-voice-widget-close:hover {
      transform: scale(1.1);
    }

    .pax-voice-widget-close svg {
      width: 16px;
      height: 16px;
      fill: white;
    }

    /* Mobile responsive */
    @media (max-width: 420px) {
      .pax-voice-widget-iframe-container {
        width: calc(100vw - 40px);
        height: 450px;
      }

      .pax-voice-widget-modal.pax-bottom-right,
      .pax-voice-widget-modal.pax-bottom-left {
        left: 20px;
        right: 20px;
      }
    }
  `;

  // Microphone icon SVG
  const micIcon = `
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
      <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
    </svg>
  `;

  // Close icon SVG
  const closeIcon = `
    <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
    </svg>
  `;

  // Create and inject styles
  const styleSheet = document.createElement('style');
  styleSheet.textContent = styles;
  document.head.appendChild(styleSheet);

  // Create button
  const button = document.createElement('button');
  button.className = `pax-voice-widget-button pax-${config.position}`;
  button.innerHTML = micIcon;
  button.setAttribute('aria-label', 'Open Pax Voice AI');
  button.setAttribute('title', 'Talk to Pax Voice AI');

  // Create modal
  const modal = document.createElement('div');
  modal.className = `pax-voice-widget-modal pax-${config.position}`;
  modal.innerHTML = `
    <div class="pax-voice-widget-iframe-container" style="position: relative;">
      <button class="pax-voice-widget-close" aria-label="Close">${closeIcon}</button>
      <iframe 
        class="pax-voice-widget-iframe" 
        src="${config.baseUrl}/widget"
        allow="microphone"
        loading="lazy"
      ></iframe>
    </div>
  `;

  // State
  let isOpen = false;

  // Toggle modal
  function toggleModal() {
    isOpen = !isOpen;
    modal.classList.toggle('pax-open', isOpen);
    button.classList.toggle('pax-active', isOpen);
    button.setAttribute('aria-expanded', isOpen.toString());
  }

  // Event listeners
  button.addEventListener('click', toggleModal);

  modal.querySelector('.pax-voice-widget-close').addEventListener('click', (e) => {
    e.stopPropagation();
    if (isOpen) toggleModal();
  });

  // Listen for messages from iframe
  window.addEventListener('message', (event) => {
    if (event.data?.type !== 'pax-voice-widget') return;

    const { event: widgetEvent, data } = event.data;
    
    switch (widgetEvent) {
      case 'ready':
        console.log('Pax Voice Widget ready');
        break;
      case 'connected':
        button.classList.add('pax-active');
        break;
      case 'disconnected':
        button.classList.remove('pax-active');
        break;
      case 'error':
        console.error('Pax Voice Widget error:', data?.message);
        break;
    }

    // Dispatch custom event for parent page to listen to
    window.dispatchEvent(new CustomEvent('paxVoiceWidget', {
      detail: { event: widgetEvent, data }
    }));
  });

  // Close modal on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      toggleModal();
    }
  });

  // Append to DOM
  document.body.appendChild(button);
  document.body.appendChild(modal);

  // Public API
  window.PaxVoiceWidget = {
    open: () => { if (!isOpen) toggleModal(); },
    close: () => { if (isOpen) toggleModal(); },
    toggle: toggleModal,
    isOpen: () => isOpen,
    config: config,
  };

  console.log('Pax Voice Widget initialized', config);
})();

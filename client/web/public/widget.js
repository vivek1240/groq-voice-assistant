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

  // Styles - Enhanced visual design while maintaining backward compatibility
  const styles = `
    .pax-voice-widget-button {
      position: fixed;
      width: ${config.buttonSize}px;
      height: ${config.buttonSize}px;
      border-radius: 50%;
      background: linear-gradient(135deg, ${config.buttonColor}, #8b5cf6);
      border: 2px solid rgba(255, 255, 255, 0.2);
      cursor: pointer;
      box-shadow: 
        0 4px 20px rgba(99, 102, 241, 0.4),
        0 0 40px rgba(139, 92, 246, 0.2),
        inset 0 1px 0 rgba(255, 255, 255, 0.2);
      z-index: ${config.zIndex};
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      animation: pax-float 3s ease-in-out infinite;
    }

    @keyframes pax-float {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-5px); }
    }

    .pax-voice-widget-button:hover {
      transform: scale(1.1) translateY(-2px);
      box-shadow: 
        0 8px 30px rgba(99, 102, 241, 0.5),
        0 0 60px rgba(139, 92, 246, 0.3),
        inset 0 1px 0 rgba(255, 255, 255, 0.3);
      border-color: rgba(255, 255, 255, 0.4);
      animation: none;
    }

    .pax-voice-widget-button:active {
      transform: scale(0.95);
    }

    .pax-voice-widget-button svg {
      width: 26px;
      height: 26px;
      fill: white;
      filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
      transition: transform 0.2s ease;
    }

    .pax-voice-widget-button:hover svg {
      transform: scale(1.1);
    }

    .pax-voice-widget-button.pax-active {
      background: linear-gradient(135deg, #10b981, #059669);
      box-shadow: 
        0 4px 20px rgba(16, 185, 129, 0.5),
        0 0 40px rgba(16, 185, 129, 0.3),
        inset 0 1px 0 rgba(255, 255, 255, 0.2);
      animation: pax-active-pulse 2s ease-in-out infinite;
    }

    @keyframes pax-active-pulse {
      0%, 100% { 
        box-shadow: 
          0 4px 20px rgba(16, 185, 129, 0.5),
          0 0 40px rgba(16, 185, 129, 0.3);
      }
      50% { 
        box-shadow: 
          0 4px 30px rgba(16, 185, 129, 0.7),
          0 0 60px rgba(16, 185, 129, 0.5);
      }
    }

    .pax-voice-widget-button.pax-active svg {
      animation: pax-pulse 1.5s ease-in-out infinite;
    }

    @keyframes pax-pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.15); }
    }

    /* Position classes */
    .pax-voice-widget-button.pax-bottom-right {
      bottom: 24px;
      right: 24px;
    }

    .pax-voice-widget-button.pax-bottom-left {
      bottom: 24px;
      left: 24px;
    }

    .pax-voice-widget-button.pax-top-right {
      top: 24px;
      right: 24px;
    }

    .pax-voice-widget-button.pax-top-left {
      top: 24px;
      left: 24px;
    }

    /* Modal */
    .pax-voice-widget-modal {
      position: fixed;
      z-index: ${parseInt(config.zIndex) + 1};
      opacity: 0;
      visibility: hidden;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      transform: scale(0.95) translateY(10px);
    }

    .pax-voice-widget-modal.pax-open {
      opacity: 1;
      visibility: visible;
      transform: scale(1) translateY(0);
    }

    .pax-voice-widget-modal.pax-bottom-right {
      bottom: 100px;
      right: 24px;
    }

    .pax-voice-widget-modal.pax-bottom-left {
      bottom: 100px;
      left: 24px;
    }

    .pax-voice-widget-modal.pax-top-right {
      top: 100px;
      right: 24px;
    }

    .pax-voice-widget-modal.pax-top-left {
      top: 100px;
      left: 24px;
    }

    .pax-voice-widget-iframe-container {
      width: 380px;
      height: 420px;
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 
        0 25px 60px rgba(0, 0, 0, 0.4),
        0 0 0 1px rgba(255, 255, 255, 0.1);
      background: linear-gradient(145deg, #0a0a0f 0%, #12121a 100%);
      position: relative;
    }

    .pax-voice-widget-iframe-container::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, rgba(139, 92, 246, 0.5), transparent);
    }

    .pax-voice-widget-iframe {
      width: 100%;
      height: 100%;
      border: none;
    }

    .pax-voice-widget-close {
      position: absolute;
      top: -10px;
      right: -10px;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: linear-gradient(135deg, #ef4444, #dc2626);
      border: 2px solid rgba(255, 255, 255, 0.2);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px rgba(239, 68, 68, 0.4);
      transition: all 0.2s ease;
    }

    .pax-voice-widget-close:hover {
      transform: scale(1.15);
      box-shadow: 0 6px 16px rgba(239, 68, 68, 0.5);
    }

    .pax-voice-widget-close svg {
      width: 14px;
      height: 14px;
      fill: white;
    }

    /* Tooltip on hover */
    .pax-voice-widget-button::after {
      content: 'Talk to Pax AI';
      position: absolute;
      right: calc(100% + 12px);
      top: 50%;
      transform: translateY(-50%);
      background: rgba(0, 0, 0, 0.9);
      color: white;
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      white-space: nowrap;
      opacity: 0;
      visibility: hidden;
      transition: all 0.2s ease;
      pointer-events: none;
    }

    .pax-voice-widget-button.pax-bottom-left::after,
    .pax-voice-widget-button.pax-top-left::after {
      right: auto;
      left: calc(100% + 12px);
    }

    .pax-voice-widget-button:hover::after {
      opacity: 1;
      visibility: visible;
    }

    .pax-voice-widget-button.pax-active::after {
      content: 'Call in progress';
    }

    /* Mobile responsive */
    @media (max-width: 420px) {
      .pax-voice-widget-iframe-container {
        width: calc(100vw - 48px);
        height: 450px;
      }

      .pax-voice-widget-modal.pax-bottom-right,
      .pax-voice-widget-modal.pax-bottom-left {
        left: 24px;
        right: 24px;
      }

      .pax-voice-widget-button::after {
        display: none;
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

 /* js/core/utils.js*/

const Utils = {
  escapeHtml: function(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
};

// Exponer globalmente
window.Utils = Utils;
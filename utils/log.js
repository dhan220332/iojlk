// export default class Log {
//   logEl = document.getElementById('log');

//   log(msg, color = '#8cf') {
//     const time = new Date().toLocaleTimeString();
//     this.logEl.innerHTML += `<span style="color:${color}">[${time}] ${msg}</span>\n`;
//     if (this.logEl.childNodes.length > 500)
//       this.logEl.innerHTML = this.logEl.innerHTML.split('\n').slice(-300).join('\n');
//     this.logEl.scrollTop = this.logEl.scrollHeight;
//     console.log(msg);
//   }
// }

export default class Log {
  constructor() {
    this.el = document.getElementById('log');
  }

  log(msg, color = '#ccc', type = 'info') {
    if (!this.el) return;

    const entry = document.createElement('div');
    entry.className = 'log-item';

    // timestamp
    const now = new Date();
    const time = now.toLocaleTimeString('en-GB', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    // dynamic color mapping
    const colorMap = {
      info: '#9cf',
      action: '#b6a0ff',
      success: '#6f6',
      warning: '#ff9',
      error: '#ff6666',
    };

    const finalColor = colorMap[type] || color;

    entry.style.color = finalColor;
    entry.style.fontSize = '12px';
    entry.style.padding = '3px 0';

    entry.textContent = `[${time}] ${msg}`;
    this.el.appendChild(entry);

    // auto scroll down
    this.el.scrollTop = this.el.scrollHeight;
  }

  info(msg) {
    this.log(msg, null, 'info');
  }

  action(msg) {
    this.log(msg, null, 'action');
  }

  success(msg) {
    this.log(msg, null, 'success');
  }

  warning(msg) {
    this.log(msg, null, 'warning');
  }

  error(msg) {
    this.log(msg, null, 'error');
  }
}

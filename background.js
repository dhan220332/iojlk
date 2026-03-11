// chrome.runtime.onInstalled.addListener(() => {
//   console.log('✅ Wurk Captcha Extension aktif.');
// });

// // buka panel kanan otomatis saat ikon di klik
// chrome.action.onClicked.addListener(async (tab) => {
//   await chrome.sidePanel.open({ windowId: tab.windowId });
//   await chrome.sidePanel.setOptions({
//     windowId: tab.windowId,
//     path: 'panel.html',
//     enabled: true,
//   });
// });
chrome.runtime.onInstalled.addListener(() => {
  console.log('✅ Wurk Captcha Extension aktif.');
  // pastikan behavior diatur saat install
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  }
});

chrome.action.onClicked.addListener(async (tab) => {
  try {
    const versionMatch = navigator.userAgent.match(/Chrome\/(\d+)/i);
    const chromeVersion = versionMatch ? parseInt(versionMatch[1], 10) : 120;

    console.log(`🌐 Detected Chrome version: ${chromeVersion}`);

    // Legacy Chrome <120 → pakai urutan lama
    if (chromeVersion < 120 && chrome.sidePanel.open) {
      console.log('🧩 Using legacy sidePanel API (<120)');
      await chrome.sidePanel.open({ windowId: tab.windowId });
      await chrome.sidePanel.setOptions({
        windowId: tab.windowId,
        path: 'panel.html',
        enabled: true,
      });
      console.log('📂 Panel dibuka (legacy API).');
      return;
    }

    // Chrome >=120 → behavior modern
    if (chrome.sidePanel.setOptions) {
      console.log('🧩 Using modern sidePanel API (>=120)');

      // pastikan klik ikon membuka panel
      if (chrome.sidePanel.setPanelBehavior) {
        await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
        console.log('⚙️ Behavior set: openPanelOnActionClick');
      }

      await chrome.sidePanel.setOptions({
        path: 'panel.html',
        enabled: true,
      });

      console.log('📂 Side panel diaktifkan, klik ikon untuk membuka.');
      return;
    }

    console.warn('⚠️ API sidePanel tidak tersedia di browser ini.');
  } catch (err) {
    console.error('❌ Gagal membuka side panel:', err);
  }
});

// Aktifkan otomatis di domain wurk.fun
chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (info.status === 'complete' && tab.url?.includes('wurk.fun')) {
    try {
      if (chrome.sidePanel.setOptions) {
        await chrome.sidePanel.setOptions({
          path: 'panel.html',
          enabled: true,
        });
        console.log('🧩 Side panel diaktifkan di wurk.fun');
      }
    } catch (err) {
      console.warn('⚠️ Tidak bisa aktifkan panel di tab:', tab.url);
    }
  }
});

import Log from '../utils/log.js';
const log = new Log();

export default class Twitter {
  USERNAME_TWITTER = '';

  constructor(username = '') {
    this.USERNAME_TWITTER = username;
  }

  // async retweetByUrl(tweetUrl) {
  //   log.log(`🔗 Membuka tweet target: ${tweetUrl}`, '#9cf');

  //   return new Promise((resolve) => {
  //     chrome.tabs.create({ url: tweetUrl }, async (tab) => {
  //       if (!tab || !tab.id) {
  //         log.log('❌ Tidak bisa membuka tab Twitter.', '#f66');
  //         return resolve(false);
  //       }

  //       const tabId = tab.id;
  //       const tweetId = tweetUrl.split('/').pop().split('?')[0];

  //       const inject = async (fn, args = []) => {
  //         try {
  //           const res = await chrome.scripting.executeScript({
  //             target: { tabId },
  //             func: fn,
  //             args,
  //           });
  //           return res?.[0]?.result;
  //         } catch {
  //           return null;
  //         }
  //       };

  //       try {
  //         // === 1. Pastikan tweet dimuat
  //         let ready = false;
  //         for (let i = 0; i < 15; i++) {
  //           const found = await inject(
  //             (tweetId) => {
  //               const arts = Array.from(document.querySelectorAll('article'));
  //               for (const a of arts) {
  //                 const link = a.querySelector('a[href*="/status/"]');
  //                 if (link && link.href.includes(tweetId)) return true;
  //               }
  //               return false;
  //             },
  //             [tweetId]
  //           );
  //           if (found) {
  //             ready = true;
  //             break;
  //           }
  //           // scroll perlahan ke bawah untuk tweet yang belum muncul
  //           await inject(() => window.scrollBy(0, window.innerHeight / 2));
  //           await new Promise((r) => setTimeout(r, 1200));
  //         }

  //         if (!ready) {
  //           log.log('⚠️ Tweet tidak ditemukan di halaman (mungkin reply tersembunyi).', '#ff9');
  //           chrome.tabs.remove(tabId);
  //           return resolve(false);
  //         }

  //         log.log('✅ Tweet target berhasil dimuat.', '#6f6');

  //         // === 2. Deteksi & klik tombol repost pada tweet target
  //         const clicked = await inject(
  //           (tweetId) => {
  //             const arts = Array.from(document.querySelectorAll('article'));
  //             let target = null;

  //             for (const a of arts) {
  //               const link = a.querySelector('a[href*="/status/"]');
  //               if (link && link.href.includes(tweetId)) {
  //                 target = a;
  //                 break;
  //               }
  //             }

  //             if (!target) return { status: 'not_found' };

  //             // cek apakah sudah diretweet
  //             const un = target.querySelector(
  //               'button[data-testid="unretweet"], div[aria-label*="Undo Repost"], div[aria-label*="Batalkan posting ulang"]'
  //             );
  //             if (un) return { status: 'already' };

  //             // cari tombol repost
  //             // const rt =
  //             //   target.querySelector('button[data-testid="retweet"]') ||
  //             //   target.querySelector('div[aria-label*="Repost"]') ||
  //             //   target.querySelector('div[aria-label*="Retweet"]') ||
  //             //   target.querySelector('div[aria-label*="Bagikan postingan"]');
  //             // cari tombol repost (support layout baru)
  //             const rt =
  //               target.querySelector('button[data-testid="retweet"]') ||
  //               target.querySelector('div[aria-label*="Repost"]') ||
  //               target.querySelector('div[aria-label*="Retweet"]') ||
  //               target.querySelector('div[aria-label*="Bagikan postingan"]') ||
  //               // fallback ke ikon SVG dua panah melengkung
  //               Array.from(target.querySelectorAll('svg'))
  //                 .find(
  //                   (svg) =>
  //                     svg.outerHTML.includes('M4.5 3.88') || svg.outerHTML.includes('Bagikan')
  //                 )
  //                 ?.closest('div[role="button"], button');

  //             if (rt) {
  //               rt.scrollIntoView({ behavior: 'instant', block: 'center' });
  //               rt.click();
  //               return { status: 'popup' };
  //             }
  //             return { status: 'not_found' };
  //           },
  //           [tweetId]
  //         );

  //         const status = clicked?.status || 'not_found';
  //         if (status === 'already') {
  //           log.log('⏩ Sudah direpost sebelumnya.', '#ff9');
  //           chrome.tabs.remove(tabId);
  //           return resolve(true);
  //         } else if (status === 'not_found') {
  //           log.log('⚠️ Tombol retweet tidak ditemukan pada tweet target.', '#ff9');
  //           chrome.tabs.remove(tabId);
  //           return resolve(false);
  //         }

  //         // === 3. Konfirmasi popup retweet
  //         let confirmed = false;
  //         for (let attempt = 1; attempt <= 5; attempt++) {
  //           confirmed = await inject(() => {
  //             const opts = document.querySelectorAll('div[role="menuitem"]');
  //             for (const el of opts) {
  //               const t = el.innerText?.toLowerCase() || '';
  //               if (t.includes('retweet') || t.includes('repost')) {
  //                 el.click();
  //                 return true;
  //               }
  //             }
  //             return false;
  //           });
  //           if (confirmed) break;
  //           log.log(`↻ Mencoba klik konfirmasi (attempt ${attempt})...`, '#ccc');
  //           await new Promise((r) => setTimeout(r, 800));
  //         }

  //         if (confirmed) log.log('✅ Retweet berhasil!', '#6f6');
  //         else log.log('⚠️ Gagal menemukan konfirmasi retweet.', '#ff9');

  //         // === 2. Klik Like jika belum di-Like ===
  //         const liked = await inject(
  //           (tweetId) => {
  //             const arts = Array.from(document.querySelectorAll('article'));
  //             const target = arts.find((a) => {
  //               const link = a.querySelector('a[href*="/status/"]');
  //               return link && link.href.includes(tweetId);
  //             });
  //             if (!target) return 'not_found';

  //             const already = target.querySelector('button[data-testid="unlike"]');
  //             if (already) return 'already_liked';

  //             const likeBtn = target.querySelector('button[data-testid="like"]');
  //             if (likeBtn) {
  //               likeBtn.scrollIntoView({ behavior: 'instant', block: 'center' });
  //               likeBtn.click();
  //               return 'liked';
  //             }
  //             return 'no_button';
  //           },
  //           [tweetId]
  //         );

  //         if (liked === 'liked') log.log('❤️ Tweet berhasil di-like.', '#f9a');
  //         else if (liked === 'already_liked') log.log('❤️ Tweet sudah di-like.', '#ccc');
  //         else log.log('⚠️ Tombol Like tidak ditemukan.', '#ff9');

  //         // === 4. Tunggu dan tutup tab
  //         await new Promise((r) => setTimeout(r, 2500));
  //         chrome.tabs.remove(tabId);
  //         resolve(true);
  //       } catch (err) {
  //         log.log(`❌ Error inject retweet: ${err.message}`, '#f66');
  //         try {
  //           chrome.tabs.remove(tabId);
  //         } catch {}
  //         resolve(false);
  //       }
  //     });
  //   });
  // }
  // async retweetByUrl(tweetUrl) {
  //   log.log(`🔗 Membuka tweet target: ${tweetUrl}`, '#9cf');

  //   return new Promise((resolve) => {
  //     // ubah jadi clean URL agar pasti tampil full tweet
  //     const tweetId = tweetUrl.split('/').pop().split('?')[0];
  //     const cleanUrl = `https://x.com/i/web/status/${tweetId}`;

  //     chrome.tabs.create({ url: cleanUrl }, async (tab) => {
  //       if (!tab || !tab.id) {
  //         log.log('❌ Tidak bisa membuka tab Twitter.', '#f66');
  //         return resolve(false);
  //       }

  //       const tabId = tab.id;

  //       const inject = async (fn, args = []) => {
  //         try {
  //           const res = await chrome.scripting.executeScript({
  //             target: { tabId },
  //             func: fn,
  //             args,
  //           });
  //           return res?.[0]?.result;
  //         } catch {
  //           return null;
  //         }
  //       };

  //       try {
  //         // === 1️⃣ Pastikan tweet dimuat
  //         let ready = false;
  //         for (let i = 0; i < 25; i++) {
  //           const found = await inject(
  //             (tweetId) => {
  //               const tweets = Array.from(
  //                 document.querySelectorAll('article[data-testid="tweet"]')
  //               );
  //               const match = tweets.find((a) =>
  //                 Array.from(a.querySelectorAll('a[href*="/status/"]')).some((h) =>
  //                   h.href.includes(tweetId)
  //                 )
  //               );

  //               // fallback struktur lama
  //               const legacy = Array.from(document.querySelectorAll('article')).find((a) => {
  //                 const link = a.querySelector('a[href*="/status/"]');
  //                 return link && link.href.includes(tweetId);
  //               });

  //               const target = match || legacy;
  //               if (target) {
  //                 target.scrollIntoView({ behavior: 'instant', block: 'center' });
  //                 return true;
  //               }

  //               // klik tombol "Show more replies" jika ada
  //               const showMore = Array.from(
  //                 document.querySelectorAll('div[role="button"] span')
  //               ).find((x) => /balasan|reply|more/i.test(x.innerText));
  //               if (showMore) showMore.click();

  //               window.scrollBy(0, window.innerHeight / 1.2);
  //               return false;
  //             },
  //             [tweetId]
  //           );

  //           if (found) {
  //             ready = true;
  //             break;
  //           }

  //           await new Promise((r) => setTimeout(r, 1000));
  //         }

  //         if (!ready) {
  //           log.log('⚠️ Tweet tidak ditemukan di halaman (layout baru X?)', '#ff9');
  //           chrome.tabs.remove(tabId);
  //           return resolve(false);
  //         }

  //         log.log('✅ Tweet target berhasil dimuat.', '#6f6');

  //         // === 2️⃣ Klik tombol Repost
  //         const clicked = await inject(
  //           (tweetId) => {
  //             const tweets = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));
  //             const target = tweets.find((a) =>
  //               Array.from(a.querySelectorAll('a[href*="/status/"]')).some((h) =>
  //                 h.href.includes(tweetId)
  //               )
  //             );
  //             if (!target) return { status: 'not_found' };

  //             // jika sudah repost
  //             const un = target.querySelector(
  //               'button[data-testid="unretweet"], div[aria-label*="Undo Repost"], div[aria-label*="Batalkan posting ulang"]'
  //             );
  //             if (un) return { status: 'already' };

  //             // cari tombol repost
  //             const rt =
  //               target.querySelector('button[data-testid="retweet"]') ||
  //               target.querySelector('div[aria-label*="Repost"]') ||
  //               target.querySelector('div[aria-label*="Retweet"]') ||
  //               Array.from(target.querySelectorAll('svg'))
  //                 .find(
  //                   (svg) =>
  //                     svg.outerHTML.includes('M4.5 3.88') ||
  //                     svg.outerHTML.includes('M16.5 6H11V4') ||
  //                     svg.outerHTML.includes('arrow')
  //                 )
  //                 ?.closest('div[role="button"], button');

  //             if (rt) {
  //               rt.scrollIntoView({ behavior: 'instant', block: 'center' });
  //               rt.click();
  //               return { status: 'popup' };
  //             }
  //             return { status: 'not_found' };
  //           },
  //           [tweetId]
  //         );

  //         const status = clicked?.status || 'not_found';
  //         if (status === 'already') {
  //           log.log('⏩ Sudah direpost sebelumnya.', '#ff9');
  //           chrome.tabs.remove(tabId);
  //           return resolve(true);
  //         } else if (status === 'not_found') {
  //           log.log('⚠️ Tombol retweet tidak ditemukan pada tweet target.', '#ff9');
  //           chrome.tabs.remove(tabId);
  //           return resolve(false);
  //         }

  //         // === 3️⃣ Konfirmasi popup repost
  //         let confirmed = false;
  //         for (let attempt = 1; attempt <= 5; attempt++) {
  //           confirmed = await inject(() => {
  //             const opts = document.querySelectorAll(
  //               'div[role="menuitem"], div[role="menuitemradio"]'
  //             );
  //             for (const el of opts) {
  //               const t = el.innerText?.toLowerCase() || '';
  //               if (t.includes('repost') || t.includes('retweet')) {
  //                 el.click();
  //                 return true;
  //               }
  //             }
  //             return false;
  //           });
  //           if (confirmed) break;
  //           log.log(`↻ Mencoba klik konfirmasi (attempt ${attempt})...`, '#ccc');
  //           await new Promise((r) => setTimeout(r, 800));
  //         }

  //         if (confirmed) log.log('✅ Retweet berhasil!', '#6f6');
  //         else log.log('⚠️ Gagal menemukan konfirmasi retweet.', '#ff9');

  //         // === 4️⃣ Klik Like (opsional)
  //         const liked = await inject(
  //           (tweetId) => {
  //             const tweets = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));
  //             const target = tweets.find((a) =>
  //               Array.from(a.querySelectorAll('a[href*="/status/"]')).some((h) =>
  //                 h.href.includes(tweetId)
  //               )
  //             );
  //             if (!target) return 'not_found';

  //             const already = target.querySelector('button[data-testid="unlike"]');
  //             if (already) return 'already_liked';

  //             const likeBtn = target.querySelector('button[data-testid="like"]');
  //             if (likeBtn) {
  //               likeBtn.scrollIntoView({ behavior: 'instant', block: 'center' });
  //               likeBtn.click();
  //               return 'liked';
  //             }
  //             return 'no_button';
  //           },
  //           [tweetId]
  //         );

  //         if (liked === 'liked') log.log('❤️ Tweet berhasil di-like.', '#f9a');
  //         else if (liked === 'already_liked') log.log('❤️ Tweet sudah di-like.', '#ccc');
  //         else log.log('⚠️ Tombol Like tidak ditemukan.', '#ff9');

  //         // === 5️⃣ Tutup tab
  //         await new Promise((r) => setTimeout(r, 2500));
  //         chrome.tabs.remove(tabId);
  //         resolve(true);
  //       } catch (err) {
  //         log.log(`❌ Error inject retweet: ${err.message}`, '#f66');
  //         try {
  //           chrome.tabs.remove(tabId);
  //         } catch {}
  //         resolve(false);
  //       }
  //     });
  //   });
  // }

  async retweetByUrl(tweetUrl) {
    log.action(`Membuka tweet target: ${tweetUrl}`);

    return new Promise((resolve) => {
      const tweetId = tweetUrl.split('/').pop().split('?')[0];
      const cleanUrl = `https://x.com/i/web/status/${tweetId}`;

      chrome.tabs.create({ url: cleanUrl }, async (tab) => {
        if (!tab || !tab.id) {
          log.error('Tidak bisa membuka tab Twitter.');
          return resolve(false);
        }

        const tabId = tab.id;

        const inject = async (fn, args = []) => {
          try {
            const res = await chrome.scripting.executeScript({
              target: { tabId },
              func: fn,
              args,
            });
            return res?.[0]?.result;
          } catch {
            return null;
          }
        };

        try {
          // === 1️⃣ Pastikan tweet dimuat
          let ready = false;
          for (let i = 0; i < 25; i++) {
            const found = await inject(
              (tweetId) => {
                const tweets = Array.from(
                  document.querySelectorAll('article[data-testid="tweet"]')
                );

                const match = tweets.find((a) =>
                  Array.from(a.querySelectorAll('a[href*="/status/"]')).some((h) =>
                    h.href.includes(tweetId)
                  )
                );

                const legacy = Array.from(document.querySelectorAll('article')).find((a) => {
                  const link = a.querySelector('a[href*="/status/"]');
                  return link && link.href.includes(tweetId);
                });

                const target = match || legacy;
                if (target) {
                  target.scrollIntoView({ behavior: 'instant', block: 'center' });
                  return true;
                }

                const showMore = Array.from(
                  document.querySelectorAll('div[role="button"] span')
                ).find((x) => /balasan|reply|more/i.test(x.innerText));
                if (showMore) showMore.click();

                window.scrollBy(0, window.innerHeight / 1.2);
                return false;
              },
              [tweetId]
            );

            if (found) {
              ready = true;
              break;
            }

            await new Promise((r) => setTimeout(r, 1000));
          }

          if (!ready) {
            log.warning('Tweet tidak ditemukan di halaman (layout baru X?)');
            chrome.tabs.remove(tabId);
            return resolve(false);
          }

          log.success('Tweet target berhasil dimuat.');

          // === 2️⃣ Klik tombol Repost
          const clicked = await inject(
            (tweetId) => {
              const tweets = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));

              const target = tweets.find((a) =>
                Array.from(a.querySelectorAll('a[href*="/status/"]')).some((h) =>
                  h.href.includes(tweetId)
                )
              );

              if (!target) return { status: 'not_found' };

              const un = target.querySelector(
                'button[data-testid="unretweet"], div[aria-label*="Undo Repost"], div[aria-label*="Batalkan posting ulang"]'
              );
              if (un) return { status: 'already' };

              const rt =
                target.querySelector('button[data-testid="retweet"]') ||
                target.querySelector('div[aria-label*="Repost"]') ||
                target.querySelector('div[aria-label*="Retweet"]') ||
                Array.from(target.querySelectorAll('svg'))
                  .find(
                    (svg) =>
                      svg.outerHTML.includes('M4.5 3.88') ||
                      svg.outerHTML.includes('M16.5 6H11V4') ||
                      svg.outerHTML.includes('arrow')
                  )
                  ?.closest('div[role="button"], button');

              if (rt) {
                rt.scrollIntoView({ behavior: 'instant', block: 'center' });
                rt.click();
                return { status: 'popup' };
              }

              return { status: 'not_found' };
            },
            [tweetId]
          );

          const status = clicked?.status || 'not_found';

          if (status === 'already') {
            log.warning('Sudah direpost sebelumnya.');
            chrome.tabs.remove(tabId);
            return resolve(true);
          }

          if (status === 'not_found') {
            log.warning('Tombol retweet tidak ditemukan pada tweet target.');
            chrome.tabs.remove(tabId);
            return resolve(false);
          }

          // === 3️⃣ Konfirmasi popup repost
          let confirmed = false;
          for (let attempt = 1; attempt <= 5; attempt++) {
            confirmed = await inject(() => {
              const opts = document.querySelectorAll(
                'div[role="menuitem"], div[role="menuitemradio"]'
              );
              for (const el of opts) {
                const t = el.innerText?.toLowerCase() || '';
                if (t.includes('repost') || t.includes('retweet')) {
                  el.click();
                  return true;
                }
              }
              return false;
            });

            if (confirmed) break;

            log.info(`Mencoba klik konfirmasi repost (attempt ${attempt})...`);
            await new Promise((r) => setTimeout(r, 800));
          }

          if (confirmed) log.success('Retweet berhasil!');
          else log.warning('Gagal menemukan konfirmasi retweet.');

          // === 4️⃣ Klik Like (opsional)
          const liked = await inject(
            (tweetId) => {
              const tweets = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));

              const target = tweets.find((a) =>
                Array.from(a.querySelectorAll('a[href*="/status/"]')).some((h) =>
                  h.href.includes(tweetId)
                )
              );

              if (!target) return 'not_found';
              if (target.querySelector('button[data-testid="unlike"]')) return 'already_liked';

              const likeBtn = target.querySelector('button[data-testid="like"]');
              if (likeBtn) {
                likeBtn.scrollIntoView({ behavior: 'instant', block: 'center' });
                likeBtn.click();
                return 'liked';
              }
              return 'no_button';
            },
            [tweetId]
          );

          if (liked === 'liked') log.success('Tweet berhasil di-like ❤️');
          else if (liked === 'already_liked') log.info('Tweet sudah di-like sebelumnya.');
          else log.warning('Tombol Like tidak ditemukan.');

          // === 5️⃣ Tutup tab
          await new Promise((r) => setTimeout(r, 2500));
          chrome.tabs.remove(tabId);

          resolve(true);
        } catch (err) {
          log.error(`Error inject retweet: ${err.message}`);
          try {
            chrome.tabs.remove(tabId);
          } catch {}
          resolve(false);
        }
      });
    });
  }

  // async commentByUrl(tweetUrl, commentText) {
  //   if (!this.USERNAME_TWITTER) {
  //     log.log('❌ API key belum diset! Masukkan di atas.', '#f66');
  //     return null;
  //   }
  //   log.log(`💬 Membuka tweet target: ${tweetUrl}`, '#9cf');

  //   return new Promise((resolve) => {
  //     chrome.tabs.create({ url: tweetUrl }, async (tab) => {
  //       if (!tab || !tab.id) {
  //         log.log('❌ Tidak bisa membuka tab Twitter.', '#f66');
  //         return resolve(false);
  //       }

  //       const tabId = tab.id;
  //       const tweetId = tweetUrl.split('/').pop().split('?')[0];

  //       const inject = async (fn, args = []) => {
  //         try {
  //           const res = await chrome.scripting.executeScript({
  //             target: { tabId },
  //             func: fn,
  //             args,
  //           });
  //           return res?.[0]?.result;
  //         } catch {
  //           return null;
  //         }
  //       };

  //       try {
  //         // === 1️⃣ Pastikan tweet target dimuat
  //         let ready = false;
  //         for (let i = 0; i < 20; i++) {
  //           const found = await inject(
  //             (tweetId) => {
  //               const tweet = Array.from(
  //                 document.querySelectorAll('article[data-testid="tweet"]')
  //               ).find((a) => a.innerHTML.includes(tweetId));
  //               if (tweet) {
  //                 tweet.scrollIntoView({ behavior: 'instant', block: 'center' });
  //                 return true;
  //               }
  //               window.scrollBy(0, window.innerHeight / 2);
  //               return false;
  //             },
  //             [tweetId]
  //           );

  //           if (found) {
  //             ready = true;
  //             break;
  //           }
  //           await new Promise((r) => setTimeout(r, 1000));
  //         }

  //         if (!ready) {
  //           log.log('⚠️ Tweet target tidak ditemukan (mungkin reply tersembunyi).', '#ff9');
  //           chrome.tabs.remove(tabId);
  //           return resolve(false);
  //         }

  //         log.log('✅ Tweet target berhasil dimuat.', '#6f6');

  //         // === 2️⃣ Klik tombol reply
  //         const clicked = await inject(
  //           (tweetId) => {
  //             const tweet = Array.from(
  //               document.querySelectorAll('article[data-testid="tweet"]')
  //             ).find((a) => a.innerHTML.includes(tweetId));
  //             if (!tweet) return { status: 'not_found' };

  //             const btn =
  //               tweet.querySelector('button[data-testid="reply"]') ||
  //               tweet.querySelector('div[data-testid="reply"]');
  //             if (!btn) return { status: 'no_reply' };

  //             btn.scrollIntoView({ behavior: 'instant', block: 'center' });
  //             btn.click();
  //             return { status: 'clicked' };
  //           },
  //           [tweetId]
  //         );

  //         if (clicked?.status !== 'clicked') {
  //           log.log('⚠️ Tombol reply tidak ditemukan.', '#ff9');
  //           chrome.tabs.remove(tabId);
  //           return resolve(false);
  //         }

  //         log.log('🟢 Popup reply terbuka, mengetik komentar...', '#0cf');
  //         await new Promise((r) => setTimeout(r, 4000));

  //         // === 3️⃣ Ketik komentar
  //         // const typed = await inject(
  //         //   (commentText) => {
  //         //     const box = document.querySelector('div[role="textbox"]');
  //         //     if (!box) return { status: 'no_box' };
  //         //     box.focus();
  //         //     document.execCommand('insertText', false, commentText);
  //         //     return { status: 'typed' };
  //         //   },
  //         //   [commentText]
  //         // );

  //         // let safeComment = commentText;
  //         // if (safeComment instanceof Promise) safeComment = await safeComment;
  //         // if (typeof safeComment !== 'string') safeComment = String(safeComment);

  //         // const typed = await inject(
  //         //   (commentText) => {
  //         //     const box = document.querySelector('div[role="textbox"]');
  //         //     if (!box) return { status: 'no_box' };
  //         //     box.focus();
  //         //     document.execCommand('insertText', false, commentText);
  //         //     return { status: 'typed' };
  //         //   },
  //         //   [safeComment]
  //         // );

  //         // --- 3️⃣ Ketik komentar dengan sanitasi penuh ---
  //         let safeComment = commentText;

  //         // Paksa resolve bila Promise atau thenable
  //         while (
  //           safeComment &&
  //           typeof safeComment === 'object' &&
  //           typeof safeComment.then === 'function'
  //         ) {
  //           safeComment = await safeComment;
  //         }

  //         // Buat deep clone untuk buang property hidden async
  //         try {
  //           safeComment = JSON.parse(JSON.stringify(safeComment));
  //         } catch {
  //           // fallback jika gagal serialize
  //           safeComment = String(safeComment);
  //         }

  //         // Pastikan string murni
  //         if (typeof safeComment !== 'string') safeComment = String(safeComment);
  //         safeComment = safeComment
  //           .replace(/\r?\n+/g, ' ')
  //           .replace(/\s+/g, ' ')
  //           .trim();

  //         log.log(`🧩 SafeComment final (preview): ${safeComment.slice(0, 60)}`, '#ccc');

  //         const typed = await inject(
  //           (commentText) => {
  //             const box = document.querySelector('div[role="textbox"]');
  //             if (!box) return { status: 'no_box' };
  //             box.focus();

  //             // Gunakan clipboard fallback jika execCommand gagal
  //             try {
  //               document.execCommand('insertText', false, commentText);
  //             } catch {
  //               box.textContent = commentText;
  //             }

  //             return { status: 'typed' };
  //           },
  //           [safeComment]
  //         );

  //         if (typed?.status !== 'typed') {
  //           log.log('⚠️ Gagal mengetik komentar.', '#ff9');
  //           chrome.tabs.remove(tabId);
  //           return resolve(false);
  //         }

  //         // === 4️⃣ Klik tombol kirim
  //         const sent = await inject(() => {
  //           const btn = Array.from(
  //             document.querySelectorAll(
  //               'button[data-testid="tweetButton"], button[data-testid="tweetButtonInline"]'
  //             )
  //           ).find((b) => b && !b.disabled);
  //           if (!btn) return { status: 'not_found' };
  //           btn.scrollIntoView({ behavior: 'instant', block: 'center' });
  //           btn.click();
  //           return { status: 'sent' };
  //         });

  //         if (sent?.status !== 'sent') {
  //           log.log('⚠️ Tombol kirim tidak ditemukan.', '#ff9');
  //           chrome.tabs.remove(tabId);
  //           return resolve(false);
  //         }

  //         // === 5️⃣ Tunggu toast "Your post was sent"
  //         log.log('⏳ Menunggu konfirmasi posting...', '#0cf');
  //         let commentUrl = null;
  //         for (let i = 0; i < 15; i++) {
  //           const toast = await inject(() => {
  //             const t = document.querySelector('[data-testid="toast"]');
  //             if (!t) return { status: 'none' };
  //             const msg = t.innerText.toLowerCase();
  //             const link = t.querySelector('a[href*="/status/"]');
  //             if (msg.includes('your post was sent'))
  //               return { status: 'sent', href: link ? link.getAttribute('href') : null };
  //             if (msg.includes('already said')) return { status: 'already' };
  //             return { status: 'pending' };
  //           });

  //           if (toast?.status === 'sent') {
  //             if (toast.href) {
  //               commentUrl = 'https://x.com' + toast.href;
  //               log.log(`✅ Komentar terkirim! Link: ${commentUrl}`, '#6f6');
  //               log.log('✅ Komentar berhasil dikirim!', '#6f6');
  //               break;
  //             } else {
  //               log.log('✅ Komentar terkirim (tanpa link toast)', '#6f6');
  //               break;
  //             }
  //           }

  //           if (toast?.status === 'already') {
  //             log.log('⚠️ Komentar sudah pernah dikirim sebelumnya.', '#ff9');
  //             break;
  //           }

  //           await new Promise((r) => setTimeout(r, 1500));
  //         }

  //         if (commentUrl) {
  //           chrome.tabs.remove(tabId);
  //           return resolve(commentUrl);
  //         }

  //         // === 6️⃣ Cek jika URL berubah jadi komentar sendiri
  //         // const loc = await inject(() => window.location.href);
  //         // if (loc.includes(`/${this.USERNAME_TWITTER}/status/`)) {
  //         //   log.log(`🔗 Link komentar langsung dari URL: ${loc}`, '#6f6');
  //         //   chrome.tabs.remove(tabId);
  //         //   return resolve(loc);
  //         // }

  //         // // === 7️⃣ Cari komentar sendiri di thread
  //         // log.log(`🔎 Mencari komentar milik @${this.USERNAME_TWITTER} di thread...`, '#0cf');
  //         // let foundLink = null;
  //         // for (let i = 0; i < 3; i++) {
  //         //   const link = await inject(
  //         //     (username) => {
  //         //       const arts = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));
  //         //       for (const a of arts) {
  //         //         const user = a.querySelector(`a[href*="/${this.USERNAME_TWITTER}"]`);
  //         //         const l = a.querySelector('a[href*="/status/"]');
  //         //         if (user && l) return l.href;
  //         //       }
  //         //       window.scrollBy(0, document.body.scrollHeight / 2);
  //         //       return null;
  //         //     },
  //         //     [this.USERNAME_TWITTER]
  //         //   );

  //         //   if (link) {
  //         //     foundLink = link;
  //         //     break;
  //         //   }
  //         //   await new Promise((r) => setTimeout(r, 2000));
  //         // }

  //         // === 7️⃣ Cari komentar sendiri di thread
  //         log.log(`🔎 Mencari komentar milik @${this.USERNAME_TWITTER} di thread...`, '#0cf');
  //         let foundLink = null;

  //         for (let i = 0; i < 3; i++) {
  //           const link = await inject(
  //             (username) => {
  //               const arts = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));
  //               for (const a of arts) {
  //                 const user = a.querySelector(`a[href*="/${username}"]`);
  //                 const l = a.querySelector('a[href*="/status/"]');
  //                 if (user && l) return l.href;
  //               }
  //               window.scrollBy(0, document.body.scrollHeight / 2);
  //               return null;
  //             },
  //             [this.USERNAME_TWITTER] // dikirim ke fungsi di atas
  //           );

  //           if (link) {
  //             foundLink = link;
  //             break;
  //           }
  //           await new Promise((r) => setTimeout(r, 2000));
  //         }

  //         if (foundLink) {
  //           log.log(`🔗 Komentar ditemukan di thread: ${foundLink}`, '#6f6');
  //           chrome.tabs.remove(tabId);
  //           return resolve(foundLink);
  //         }

  //         log.log('❌ Tidak dapat menemukan link komentar.', '#f66');
  //         chrome.tabs.remove(tabId);
  //         return resolve(false);
  //       } catch (err) {
  //         log.log(`❌ Error inject komentar: ${err.message}`, '#f66');
  //         try {
  //           chrome.tabs.remove(tabId);
  //         } catch {}
  //         resolve(false);
  //       }
  //     });
  //   });
  // }

  async commentByUrl(tweetUrl, commentText) {
    if (!this.USERNAME_TWITTER) {
      log.error('API key belum diset! Masukkan di atas.');
      return null;
    }

    log.action(`Membuka tweet target: ${tweetUrl}`);

    return new Promise((resolve) => {
      chrome.tabs.create({ url: tweetUrl }, async (tab) => {
        if (!tab || !tab.id) {
          log.error('Tidak bisa membuka tab Twitter.');
          return resolve(false);
        }

        const tabId = tab.id;
        const tweetId = tweetUrl.split('/').pop().split('?')[0];

        const inject = async (fn, args = []) => {
          try {
            const res = await chrome.scripting.executeScript({
              target: { tabId },
              func: fn,
              args,
            });
            return res?.[0]?.result;
          } catch {
            return null;
          }
        };

        try {
          // === 1️⃣ Pastikan tweet dimuat
          let ready = false;
          for (let i = 0; i < 20; i++) {
            const found = await inject(
              (tweetId) => {
                const tweet = Array.from(
                  document.querySelectorAll('article[data-testid="tweet"]')
                ).find((a) => a.innerHTML.includes(tweetId));

                if (tweet) {
                  tweet.scrollIntoView({ behavior: 'instant', block: 'center' });
                  return true;
                }

                window.scrollBy(0, window.innerHeight / 2);
                return false;
              },
              [tweetId]
            );

            if (found) {
              ready = true;
              break;
            }

            await new Promise((r) => setTimeout(r, 1000));
          }

          if (!ready) {
            log.warning('Tweet target tidak ditemukan (mungkin reply tersembunyi).');
            chrome.tabs.remove(tabId);
            return resolve(false);
          }

          log.success('Tweet target berhasil dimuat.');

          // === 2️⃣ Klik tombol reply
          const clicked = await inject(
            (tweetId) => {
              const tweet = Array.from(
                document.querySelectorAll('article[data-testid="tweet"]')
              ).find((a) => a.innerHTML.includes(tweetId));

              if (!tweet) return { status: 'not_found' };

              const btn =
                tweet.querySelector('button[data-testid="reply"]') ||
                tweet.querySelector('div[data-testid="reply"]');

              if (!btn) return { status: 'no_reply' };

              btn.scrollIntoView({ behavior: 'instant', block: 'center' });
              btn.click();
              return { status: 'clicked' };
            },
            [tweetId]
          );

          if (clicked?.status !== 'clicked') {
            log.warning('Tombol reply tidak ditemukan.');
            chrome.tabs.remove(tabId);
            return resolve(false);
          }

          log.action('Popup reply terbuka, mengetik komentar...');
          await new Promise((r) => setTimeout(r, 4000));

          // === 3️⃣ Sanitasi komentar
          let safeComment = commentText;

          while (
            safeComment &&
            typeof safeComment === 'object' &&
            typeof safeComment.then === 'function'
          ) {
            safeComment = await safeComment;
          }

          try {
            safeComment = JSON.parse(JSON.stringify(safeComment));
          } catch {
            safeComment = String(safeComment);
          }

          if (typeof safeComment !== 'string') safeComment = String(safeComment);

          safeComment = safeComment
            .replace(/\r?\n+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();

          log.info(`SafeComment preview: ${safeComment.slice(0, 60)}`);

          const typed = await inject(
            (commentText) => {
              const box = document.querySelector('div[role="textbox"]');
              if (!box) return { status: 'no_box' };

              box.focus();

              try {
                document.execCommand('insertText', false, commentText);
              } catch {
                box.textContent = commentText;
              }

              return { status: 'typed' };
            },
            [safeComment]
          );

          if (typed?.status !== 'typed') {
            log.warning('Gagal mengetik komentar.');
            chrome.tabs.remove(tabId);
            return resolve(false);
          }

          // === 4️⃣ Klik kirim
          const sent = await inject(() => {
            const btn = Array.from(
              document.querySelectorAll(
                'button[data-testid="tweetButton"], button[data-testid="tweetButtonInline"]'
              )
            ).find((b) => b && !b.disabled);

            if (!btn) return { status: 'not_found' };

            btn.scrollIntoView({ behavior: 'instant', block: 'center' });
            btn.click();

            return { status: 'sent' };
          });

          if (sent?.status !== 'sent') {
            log.warning('Tombol kirim tidak ditemukan.');
            chrome.tabs.remove(tabId);
            return resolve(false);
          }

          log.info('Menunggu konfirmasi posting...');

          // === 5️⃣ Tunggu toast
          let commentUrl = null;

          for (let i = 0; i < 15; i++) {
            const toast = await inject(() => {
              const t = document.querySelector('[data-testid="toast"]');
              if (!t) return { status: 'none' };

              const msg = t.innerText.toLowerCase();
              const link = t.querySelector('a[href*="/status/"]');

              if (msg.includes('your post was sent'))
                return {
                  status: 'sent',
                  href: link ? link.getAttribute('href') : null,
                };

              if (msg.includes('already said')) return { status: 'already' };

              return { status: 'pending' };
            });

            if (toast?.status === 'sent') {
              if (toast.href) {
                commentUrl = 'https://x.com' + toast.href;
                log.success(`Komentar terkirim! Link: ${commentUrl}`);
              } else {
                log.success('Komentar terkirim (tanpa link toast)');
              }
              break;
            }

            if (toast?.status === 'already') {
              log.warning('Komentar sudah pernah dikirim sebelumnya.');
              break;
            }

            await new Promise((r) => setTimeout(r, 1500));
          }

          if (commentUrl) {
            chrome.tabs.remove(tabId);
            return resolve(commentUrl);
          }

          // === 6️⃣ Cari komentar sendiri di thread
          log.action(`Mencari komentar milik @${this.USERNAME_TWITTER} di thread...`);

          let foundLink = null;

          for (let i = 0; i < 3; i++) {
            const link = await inject(
              (username) => {
                const arts = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));
                for (const a of arts) {
                  const user = a.querySelector(`a[href*="/${username}"]`);
                  const l = a.querySelector('a[href*="/status/"]');
                  if (user && l) return l.href;
                }

                window.scrollBy(0, document.body.scrollHeight / 2);
                return null;
              },
              [this.USERNAME_TWITTER]
            );

            if (link) {
              foundLink = link;
              break;
            }

            await new Promise((r) => setTimeout(r, 2000));
          }

          if (foundLink) {
            log.success(`Komentar ditemukan: ${foundLink}`);
            chrome.tabs.remove(tabId);
            return resolve(foundLink);
          }

          log.error('Tidak dapat menemukan link komentar.');
          chrome.tabs.remove(tabId);
          return resolve(false);
        } catch (err) {
          log.error(`Error inject komentar: ${err.message}`);
          try {
            chrome.tabs.remove(tabId);
          } catch {}
          resolve(false);
        }
      });
    });
  }

  // async extractTagsFromText(tweetText) {
  //   /**
  //    * Ambil semua hashtag (#Something) dan token ($Something) dari teks tweet.
  //    * Acak urutannya bila lebih dari 3, dan ambil maksimal 3.
  //    * Kembalikan string seperti "#WURKMEME $WURK".
  //    */
  //   if (!tweetText) return '';

  //   const tags = tweetText.match(/([#$][A-Za-z0-9_]+)/g) || [];
  //   const uniqueTags = [...new Set(tags)];

  //   // Jika lebih dari 3, acak dan ambil 2–3 tag acak
  //   if (uniqueTags.length > 3) {
  //     // Fisher–Yates shuffle
  //     for (let i = uniqueTags.length - 1; i > 0; i--) {
  //       const j = Math.floor(Math.random() * (i + 1));
  //       [uniqueTags[i], uniqueTags[j]] = [uniqueTags[j], uniqueTags[i]];
  //     }

  //     // Ambil acak 2 atau 3 tag
  //     const count = Math.floor(Math.random() * 2) + 2; // 2–3
  //     return uniqueTags.slice(0, count).join(' ');
  //   }

  //   return uniqueTags.join(' ');
  // }

  async extractTagsFromText(tweetText) {
    if (!tweetText) {
      log.warning('extractTags: tweetText kosong.');
      return '';
    }

    log.action('Mengambil hashtag & token dari tweet...');

    const tags = tweetText.match(/([#$][A-Za-z0-9_]+)/g) || [];
    const uniqueTags = [...new Set(tags)];

    if (uniqueTags.length === 0) {
      log.warning('Tidak ada tag (# or $) ditemukan pada tweet.');
      return '';
    }

    log.info(`Ditemukan ${uniqueTags.length} tag unik.`);

    // lebih dari 3 → acak → ambil 2–3
    if (uniqueTags.length > 3) {
      // shuffle
      for (let i = uniqueTags.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [uniqueTags[i], uniqueTags[j]] = [uniqueTags[j], uniqueTags[i]];
      }

      const count = Math.floor(Math.random() * 2) + 2; // 2–3
      const result = uniqueTags.slice(0, count).join(' ');

      log.success(`Tags terpilih (acak): ${result}`);
      return result;
    }

    const result = uniqueTags.join(' ');
    log.success(`Tags terpilih: ${result}`);
    return result;
  }

  // async isAlreadyCommented(url, username, commentText) {
  //   try {
  //     const pageText = await fetch(url).then((r) => r.text());
  //     const snippet = commentText.slice(0, 20).toLowerCase();
  //     return (
  //       pageText.toLowerCase().includes(username.toLowerCase()) &&
  //       pageText.toLowerCase().includes(snippet)
  //     );
  //   } catch {
  //     return false;
  //   }
  // }

  async isAlreadyCommented(url, username, commentText) {
    log.action(`Cek apakah komentar sudah pernah dikirim (URL: ${url})`);

    if (!url || !username || !commentText) {
      log.error('Parameter isAlreadyCommented tidak lengkap.');
      return false;
    }

    try {
      const pageText = await fetch(url).then((r) => r.text());

      const snippet = commentText.slice(0, 20).toLowerCase();
      const foundUser = pageText.toLowerCase().includes(username.toLowerCase());
      const foundText = pageText.toLowerCase().includes(snippet);

      if (foundUser && foundText) {
        log.warning('Komentar sudah ditemukan di halaman — skip.');
        return true;
      }

      log.info('Komentar belum pernah ditemukan — lanjut.');
      return false;
    } catch (err) {
      log.error(`Gagal cek komentar: ${err.message}`);
      return false;
    }
  }
}

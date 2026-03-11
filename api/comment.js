// import Log from '../utils/log.js';
// const log = new Log();
// export async function generateCommentv2(messageMarkdown, tweetText) {
//   try {
//     const instruction = messageMarkdown?.trim() || '';
//     const basePrompt = `
// You're writing a positive, natural, and human-like Twitter comment.
// Instruction from creator: "${instruction}"
// Tweet content: "${tweetText}"
// Respond with ONLY one short comment (max 25 words), no hashtags or emojis repetition, and sound like a real user.
// `;

//     const res = await puter.ai.chat(basePrompt);

//     const generated =
//       res.output ||
//       res.message?.content ||
//       res.choices?.[0]?.message?.content ||
//       res.choices?.[0]?.text ||
//       res.generated_text ||
//       res.outputs?.[0]?.generated_text ||
//       res.data?.[0]?.generated_text ||
//       '';
//     if (!generated || typeof generated !== 'string' || !generated.trim()) {
//       log('⚠️ AI tidak menghasilkan konten valid, gunakan fallback.', '#ff9');
//       return null;
//     }
//     // 🧹 Bersihkan hasil AI
//     const comment = generated
//       .replace(/\r?\n+/g, ' ')
//       .replace(/["*_`]+/g, '')
//       .replace(/\s+/g, ' ')
//       .trim();

//     log.log(`💬 Komentar dihasilkan (${comment.split(' ').length} kata): ${comment}`, '#9cf');
//     return comment;
//   } catch (err) {
//     log.log(`❌ Gagal generate comment: ${err.message}`, '#f66');
//     console.error(err);
//     return null;
//   }
// }
// import Log from '../utils/log.js';
// const log = new Log();

// export async function generateCommentv2(messageMarkdown, tweetText) {
//   const MAX_RETRIES = 3;
//   let attempt = 0;

//   while (attempt < MAX_RETRIES) {
//     attempt++;
//     try {
//       const instruction = messageMarkdown?.trim() || '';
//       const basePrompt = `
// You are a concise, natural-sounding Twitter user.
// Write one short, relevant comment (under 100 characters) about the following tweet.
// Avoid repeating emojis, hashtags, or promotional language.
// Keep it human and conversational.

// Tweet content:
// "${tweetText}"

// Instruction from creator (if any):
// "${instruction}"

// Respond with ONLY the comment text (no quotes, no markdown, no explanations).
// `;

//       log.log(`🧠 [AI] Generate attempt ${attempt}...`, '#9cf');
//       const res = await puter.ai.chat(basePrompt);

//       let generated =
//         res.output ||
//         res.message?.content ||
//         res.choices?.[0]?.message?.content ||
//         res.choices?.[0]?.text ||
//         res.generated_text ||
//         res.outputs?.[0]?.generated_text ||
//         res.data?.[0]?.generated_text ||
//         '';

//       // Jika hasil berupa Promise atau object, ubah ke string kosong
//       if (typeof generated !== 'string') generated = String(generated);

//       // 🧹 Bersihkan hasil mentah
//       let comment = generated
//         .replace(/\r?\n+/g, ' ')
//         .replace(/["*_`]+/g, '')
//         .replace(/\s+/g, ' ')
//         .trim();

//       // 🚫 Hilangkan sisa "[object Promise]" atau "[object Object]"
//       comment = comment
//         .replace(/\[object\sPromise\]/gi, '')
//         .replace(/\[object\sObject\]/gi, '')
//         .trim();

//       // Pangkas ke 100 karakter maksimum
//       if (comment.length > 100) comment = comment.slice(0, 97).trim() + '...';

//       // Jika kosong atau terlalu pendek, ulang

//       log.log(`💬 Komentar dihasilkan (${comment.length} karakter): ${comment}`, '#9cf');
//       return comment;
//     } catch (err) {
//       log.log(`❌ Gagal generate comment (percobaan ${attempt}): ${err.message}`, '#f66');
//       if (attempt >= MAX_RETRIES) throw err;
//     }
//   }

//   log.log('❌ Gagal menghasilkan komentar setelah 3 percobaan.', '#f66');
//   return null;
// }

// import Log from '../utils/log.js';
// const log = new Log();

// export async function generateCommentv2(messageMarkdown, tweetText) {
//   const MAX_RETRIES = 3;
//   let attempt = 0;

//   // 🔧 Helper untuk aman mengambil string dari berbagai bentuk data
//   async function extractString(value) {
//     if (!value) return '';
//     if (value instanceof Promise) value = await value;
//     if (typeof value === 'object') {
//       const possible =
//         value?.output ||
//         value?.message?.content ||
//         value?.choices?.[0]?.message?.content ||
//         value?.choices?.[0]?.text ||
//         value?.generated_text ||
//         value?.outputs?.[0]?.generated_text ||
//         value?.data?.[0]?.generated_text ||
//         null;
//       return await extractString(possible);
//     }
//     return String(value);
//   }

//   while (attempt < MAX_RETRIES) {
//     attempt++;
//     try {
//       const instruction = messageMarkdown?.trim() || '';
//       const basePrompt = `
// You are a concise, natural-sounding Twitter user.
// Write one short, relevant comment (under 100 characters) about the following tweet.
// Avoid repeating emojis, hashtags, or promotional language.
// Keep it human and conversational.

// Tweet content:
// "${tweetText}"

// Instruction from creator (if any):
// "${instruction}"

// Respond with ONLY the comment text (no quotes, no markdown, no explanations).
// `;

//       log.log(`🧠 [AI] Generate attempt ${attempt}...`, '#9cf');

//       const res = await puter.ai.chat(basePrompt);

//       // 🧩 Gunakan helper agar hasil pasti string
//       const generated = (await extractString(res)).trim();

//       // === Validasi hasil ===
//       if (!generated) {
//         log.log('⚠️ AI tidak menghasilkan konten valid, coba ulang...', '#ff9');
//         if (attempt < MAX_RETRIES) {
//           await new Promise((r) => setTimeout(r, 1500));
//           continue;
//         }
//         return null;
//       }

//       // 🧹 Bersihkan hasil
//       let comment = generated
//         .replace(/\r?\n+/g, ' ')
//         .replace(/["*_`]+/g, '')
//         .replace(/\s+/g, ' ')
//         .trim();

//       // Batasi maksimal 100 karakter
//       if (comment.length > 100) comment = comment.slice(0, 97).trim() + '...';

//       // Terlalu pendek (<10) → retry
//       // if (comment.length < 10) {
//       //   log.log(`⚠️ Komentar terlalu pendek: "${comment}"`, '#ff9');
//       //   continue;
//       // }

//       log.log(`💬 Komentar dihasilkan (${comment.length} karakter): ${comment}`, '#9cf');
//       return comment;
//     } catch (err) {
//       log.log(`❌ Gagal generate comment (percobaan ${attempt}): ${err.message}`, '#f66');
//       if (attempt >= MAX_RETRIES) throw err;
//     }
//   }

//   log.log('❌ Gagal menghasilkan komentar setelah 3 percobaan.', '#f66');
//   return null;
// }

// import Log from '../utils/log.js';
// const log = new Log();

// export async function generateCommentv2(messageMarkdown, tweetText) {
//   const MAX_RETRIES = 3;
//   let attempt = 0;

//   while (attempt < MAX_RETRIES) {
//     attempt++;
//     try {
//       const instruction = messageMarkdown?.trim() || '';
//       const basePrompt = `
// You are a concise, natural-sounding Twitter user.
// Write one short, relevant comment (under 100 characters) about the following tweet.
// Avoid repeating emojis, hashtags, or promotional language.
// Keep it human and conversational.

// Tweet content:
// "${tweetText}"

// Instruction from creator (if any):
// "${instruction}"

// Respond with ONLY the comment text (no quotes, no markdown, no explanations).
// `;

//       log.log(`🧠 [AI] Generate attempt ${attempt}...`, '#9cf');

//       // Pastikan hasil dari puter.ai.chat() sudah selesai sepenuhnya
//       const res = await puter.ai.chat(basePrompt);

//       // Await setiap kemungkinan field agar tidak menghasilkan [object Promise]
//       let generated =
//         (await res?.output) ||
//         (await res?.message?.content) ||
//         (await res?.choices?.[0]?.message?.content) ||
//         (await res?.choices?.[0]?.text) ||
//         (await res?.generated_text) ||
//         (await res?.outputs?.[0]?.generated_text) ||
//         (await res?.data?.[0]?.generated_text) ||
//         '';

//       // Jika bukan string, ubah ke string agar tidak [object Object] atau [object Promise]
//       if (typeof generated !== 'string') generated = JSON.stringify(generated);

//       // === Validasi hasil ===
//       if (!generated || !generated.trim()) {
//         log.log('⚠️ AI tidak menghasilkan konten valid, coba ulang...', '#ff9');
//         if (attempt < MAX_RETRIES) {
//           await new Promise((r) => setTimeout(r, 1500)); // tunggu 1.5s sebelum retry
//           continue;
//         }
//         return null;
//       }

//       // 🧹 Bersihkan hasil
//       let comment = generated
//         .replace(/\r?\n+/g, ' ')
//         .replace(/["*_`]+/g, '')
//         .replace(/\s+/g, ' ')
//         .trim();

//       // Pangkas ke 120 karakter maksimum
//       if (comment.length > 120) comment = comment.slice(0, 117).trim() + '...';

//       // Jika terlalu pendek (< 10 karakter), ulang
//       if (comment.length < 10) {
//         log.log(`⚠️ Komentar terlalu pendek: "${comment}"`, '#ff9');
//         continue;
//       }

//       log.log(`💬 Komentar dihasilkan (${comment.length} karakter): ${comment}`, '#9cf');
//       return comment;
//     } catch (err) {
//       log.log(`❌ Gagal generate comment (percobaan ${attempt}): ${err.message}`, '#f66');
//       if (attempt >= MAX_RETRIES) throw err;
//     }
//   }

//   log.log('❌ Gagal menghasilkan komentar setelah 3 percobaan.', '#f66');
//   return null;
// }

// export async function generateCommentv2(messageMarkdown, tweetText) {
//   const MAX_RETRIES = 3;
//   let attempt = 0;

//   while (attempt < MAX_RETRIES) {
//     attempt++;
//     try {
//       const instruction = messageMarkdown?.trim() || '';
//       const basePrompt = `
// You are a concise, natural-sounding Twitter user.
// Write one short, relevant, and comment (under 120 characters) about the following tweet.
// Avoid repeating emojis, hashtags, or promotional language.
// Keep it human and conversational.
// Tweet content:
// "${tweetText}"
// Instruction from creator (if any):
// "${instruction}"

// Respond with ONLY the comment text (no quotes, no markdown, no explanations).
// `;

//       log.log(`🧠 [AI] Generate attempt ${attempt}...`, '#9cf');
//       const res = await puter.ai.chat(basePrompt);

//       const generated =
//         res.output ||
//         res.message?.content ||
//         res.choices?.[0]?.message?.content ||
//         res.choices?.[0]?.text ||
//         res.generated_text ||
//         res.outputs?.[0]?.generated_text ||
//         res.data?.[0]?.generated_text ||
//         '';

//       // === Validasi hasil ===
//       if (!generated || typeof generated !== 'string' || !generated.trim()) {
//         log.log('⚠️ AI tidak menghasilkan konten valid, coba ulang...', '#ff9');
//         if (attempt < MAX_RETRIES) {
//           await new Promise((r) => setTimeout(r, 1500)); // tunggu 1.5s sebelum retry
//           continue;
//         }
//         return null;
//       }

//       let comment = generated
//         .replace(/\r?\n+/g, ' ')
//         .replace(/["*_`]+/g, '')
//         .replace(/\s+/g, ' ')
//         .trim();

//       // Pangkas ke 120 karakter maksimum
//       if (comment.length > 120) comment = comment.slice(0, 117).trim() + '...';

//       // Jika terlalu pendek (< 10 karakter) → kemungkinan tidak natural, retry
//       if (comment.length < 10) {
//         log.log(`⚠️ Komentar terlalu pendek: "${comment}"`, '#ff9');
//         continue;
//       }

//       log.log(`💬 Komentar dihasilkan (${comment.length} karakter): ${comment}`, '#9cf');
//       return comment;
//     } catch (err) {
//       log.log(`❌ Gagal generate comment (percobaan ${attempt}): ${err.message}`, '#f66');
//       if (attempt >= MAX_RETRIES) throw err;
//     }
//   }

//   log.log('❌ Gagal menghasilkan komentar setelah 3 percobaan.', '#f66');
//   return null;
// }

// import Log from '../utils/log.js';
// const log = new Log();

// export async function generateCommentv2(messageMarkdown, tweetText) {
//   const MAX_RETRIES = 3;
//   let attempt = 0;

//   while (attempt < MAX_RETRIES) {
//     attempt++;
//     try {
//       const instruction = messageMarkdown?.trim() || '';
//       const basePrompt = `
// You are a concise, natural-sounding Twitter user.
// Write one short, relevant comment (under 100 characters) about the following tweet.
// Avoid repeating emojis, hashtags, or promotional language.
// Keep it human and conversational.

// Tweet content:
// "${tweetText}"

// Instruction from creator (if any):
// "${instruction}"

// Respond with ONLY the comment text (no quotes, no markdown, no explanations).
// `;

//       log.log(`🧠 [AI] Generate attempt ${attempt}...`, '#9cf');

//       const res = await puter.ai.chat(basePrompt);

//       // tunggu semua kemungkinan promise resolve dulu
//       let rawOutput = res?.output;
//       if (rawOutput instanceof Promise) rawOutput = await rawOutput;

//       let generated =
//         rawOutput ||
//         res?.message?.content ||
//         res?.choices?.[0]?.message?.content ||
//         res?.choices?.[0]?.text ||
//         res?.generated_text ||
//         res?.outputs?.[0]?.generated_text ||
//         res?.data?.[0]?.generated_text ||
//         '';

//       if (generated instanceof Promise) generated = await generated;

//       if (typeof generated !== 'string') generated = JSON.stringify(generated);
//       generated = generated.replace(/\r?\n+/g, ' ').trim();

//       // 🧹 Bersihkan hasil akhir
//       let comment = generated
//         .replace(/\r?\n+/g, ' ')
//         .replace(/["*_`]+/g, '')
//         .replace(/\[object\sPromise\]/gi, '')
//         .replace(/\[object\sObject\]/gi, '')
//         .replace(/\s+/g, ' ')
//         .trim();

//       // Pangkas ke 100 karakter
//       if (comment.length > 100) comment = comment.slice(0, 97).trim() + '...';

//       log.log(`💬 Komentar dihasilkan (${comment.length} karakter): ${comment}`, '#9cf');
//       return comment;
//     } catch (err) {
//       log.log(`❌ Gagal generate comment (percobaan ${attempt}): ${err.message}`, '#f66');
//       if (attempt >= MAX_RETRIES) throw err;
//     }
//   }

//   log.log('❌ Gagal menghasilkan komentar setelah 3 percobaan.', '#f66');
//   return null;
// }
import Log from '../utils/log.js';
const log = new Log();

export async function generateCommentv2(messageMarkdown, tweetText) {
  const MAX_RETRIES = 3;
  let attempt = 0;

  while (attempt < MAX_RETRIES) {
    attempt++;

    try {
      const instruction = messageMarkdown?.trim() || '';
      const basePrompt = `
You are a concise, natural-sounding Twitter user.
Write one short, relevant comment (under 100 characters) about the following tweet.
Avoid repeating emojis, hashtags, or promotional language.
Keep it human and conversational.

Tweet content:
"${tweetText}"

Instruction from creator (if any):
"${instruction}"

Respond with ONLY the comment text (no quotes, no markdown, no explanations).
`;

      log.action(`🧠 Generate comment (attempt ${attempt})...`);

      const res = await puter.ai.chat(basePrompt);

      // Ambil nilai dari berbagai kemungkinan struktur API
      let generated =
        res?.output ||
        res?.message?.content ||
        res?.choices?.[0]?.message?.content ||
        res?.choices?.[0]?.text ||
        res?.generated_text ||
        res?.outputs?.[0]?.generated_text ||
        res?.data?.[0]?.generated_text ||
        '';

      // Jika Promise → tunggu
      if (generated instanceof Promise) generated = await generated;

      // Pastikan string
      if (typeof generated !== 'string') generated = String(generated);

      // Bersihkan newline & karakter aneh
      let comment = generated
        .replace(/\r?\n+/g, ' ')
        .replace(/["*_`]+/g, '')
        .replace(/\[object\sPromise\]/gi, '')
        .replace(/\[object\sObject\]/gi, '')
        .replace(/\s+/g, ' ')
        .trim();

      // Potong ke 100 karakter maksimal
      if (comment.length > 100) comment = comment.slice(0, 97).trim() + '...';

      if (!comment || comment.length < 5) {
        log.warning(`Komentar terlalu pendek atau kosong, retry...`);
        await new Promise((res) => setTimeout(res, 1500));
        continue;
      }

      log.success(`Komentar berhasil dihasilkan (${comment.length} chars)`);
      return comment;
    } catch (err) {
      log.error(`Gagal generate comment (try ${attempt}): ${err.message}`);

      if (attempt < MAX_RETRIES) {
        await new Promise((res) => setTimeout(res, 1500));
        continue;
      }
    }
  }

  log.error(`Gagal menghasilkan komentar setelah ${MAX_RETRIES} percobaan`);
  return null;
}

/**
 * Data Telegram untuk pengujian. ADMIN_CHAT_ID sama dengan TELEGRAM_CHAT_ID di tests/setup/test-setup.js.
 */
const ADMIN_CHAT_ID = 1001;
const STRANGER_CHAT_ID = 2002;

let updateId = 0;

/** Update Telegram tiruan berisi satu pesan teks, seperti yang diterima dari getUpdates. */
function messageUpdate(text, chatId = ADMIN_CHAT_ID) {
  updateId += 1;
  return {
    update_id: updateId,
    message: {
      message_id: updateId,
      date: 1797900000,
      chat: { id: chatId, type: 'private' },
      from: { id: chatId, is_bot: false, first_name: 'Penguji' },
      text,
    },
  };
}

module.exports = { ADMIN_CHAT_ID, STRANGER_CHAT_ID, messageUpdate };

/**
 * Bentuk respons tiruan dari Google Gemini (@google/genai) untuk pengujian.
 */
const textResponse = (text) => ({ text });

const jsonResponse = (data) => ({ text: JSON.stringify(data) });

const quizQuestions = [
  'Apa itu encapsulation?',
  'Mengapa encapsulation melindungi data?',
  'Berikan satu contoh encapsulation!',
];

const quizPayload = {
  questions: quizQuestions,
  answers: ['Membungkus data dan method', 'Agar data tidak diubah sembarangan', 'tidak tahu'],
};

const evaluationResult = {
  results: [
    { status: 'benar', feedback: 'Tepat.' },
    { status: 'sebagian', feedback: 'Tambahkan peran getter/setter.' },
    { status: 'salah', feedback: 'Coba pikirkan remote TV.' },
  ],
  summary: 'Pelajari lagi contoh penerapan encapsulation.',
};

/** Error tiruan seperti yang dilempar SDK Gemini (punya properti status). */
function apiError(status, message = 'error dari Gemini') {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = { textResponse, jsonResponse, quizQuestions, quizPayload, evaluationResult, apiError };

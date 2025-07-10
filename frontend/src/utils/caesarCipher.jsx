/**
 * Caesar Cipher Utility Functions
 * Handles encoding and decoding for the MFA challenge
 */

/**
 * Encode a message using Caesar cipher
 * @param {string} text - The text to encode
 * @param {number} shift - The shift amount (1-25)
 * @returns {string} - The encoded text
 */
export const caesarEncode = (text, shift) => {
  if (!text || !shift) return text;
  
  return text.toUpperCase().split('').map(char => {
    // Keep spaces and non-alphabetic characters unchanged
    if (char === ' ' || char < 'A' || char > 'Z') {
      return char;
    }
    
    // Shift the character
    const charCode = char.charCodeAt(0);
    const shiftedCode = ((charCode - 65 + shift) % 26) + 65;
    return String.fromCharCode(shiftedCode);
  }).join('');
};

/**
 * Decode a message using Caesar cipher
 * @param {string} text - The text to decode
 * @param {number} shift - The shift amount used for encoding
 * @returns {string} - The decoded text
 */
export const caesarDecode = (text, shift) => {
  if (!text || !shift) return text;
  
  // Decoding is just encoding with the negative shift
  return caesarEncode(text, 26 - shift);
};

/**
 * Generate a random shift value
 * @returns {number} - Random shift between 1 and 25
 */
export const generateRandomShift = () => {
  return Math.floor(Math.random() * 25) + 1;
};

/**
 * Validate if the decoded answer matches the expected result
 * @param {string} userAnswer - User's decoded answer
 * @param {string} correctAnswer - The correct decoded answer
 * @returns {boolean} - Whether the answers match
 */
export const validateCaesarAnswer = (userAnswer, correctAnswer) => {
  if (!userAnswer || !correctAnswer) return false;
  
  const normalizedUser = userAnswer.trim().toUpperCase();
  const normalizedCorrect = correctAnswer.trim().toUpperCase();
  
  return normalizedUser === normalizedCorrect;
};

/**
 * Generate alphabet mapping for display
 * @param {number} shift - The shift amount
 * @returns {object} - Object with original and shifted alphabets
 */
export const getAlphabetMapping = (shift) => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const shiftedAlphabet = caesarEncode(alphabet, shift);
  
  return {
    original: alphabet.split(''),
    shifted: shiftedAlphabet.split('')
  };
};

/**
 * Common phrases for Caesar cipher challenges
 */
export const CIPHER_PHRASES = [
  'HELLO WORLD',
  'SECURITY CHECK',
  'DALSCOOTER ROCKS',
  'CRYPTO CHALLENGE',
  'WELCOME ABOARD',
  'AUTHENTICATION',
  'SUCCESS UNLOCKED',
  'RIDE SAFELY',
  'ELECTRIC FUTURE',
  'SMART MOBILITY',
  'URBAN TRANSPORT',
  'GREEN ENERGY'
];

/**
 * Generate a random Caesar cipher challenge
 * @returns {object} - Challenge object with encoded text, shift, and answer
 */
export const generateCaesarChallenge = () => {
  const phrase = CIPHER_PHRASES[Math.floor(Math.random() * CIPHER_PHRASES.length)];
  const shift = generateRandomShift();
  const encodedPhrase = caesarEncode(phrase, shift);
  
  return {
    challenge: encodedPhrase,
    shift: shift,
    answer: phrase,
    hint: `Each letter is shifted by ${shift} positions in the alphabet`
  };
};

/**
 * Get difficulty level based on shift amount
 * @param {number} shift - The shift amount
 * @returns {string} - Difficulty level
 */
export const getDifficultyLevel = (shift) => {
  if (shift <= 5 || shift >= 22) return 'Easy';
  if (shift <= 10 || shift >= 17) return 'Medium';
  return 'Hard';
};

/**
 * Calculate score based on attempts and difficulty
 * @param {number} attempts - Number of attempts taken
 * @param {number} shift - The shift amount
 * @returns {number} - Score out of 100
 */
export const calculateCipherScore = (attempts, shift) => {
  const difficultyMultiplier = getDifficultyLevel(shift) === 'Hard' ? 1.2 : 
                              getDifficultyLevel(shift) === 'Medium' ? 1.1 : 1.0;
  
  const baseScore = Math.max(100 - (attempts - 1) * 20, 20);
  return Math.round(baseScore * difficultyMultiplier);
};
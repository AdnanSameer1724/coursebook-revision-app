class MemoryStorageService {
  constructor() {
    this.pdfs = new Map();
    this.quizAttempts = new Map();
    this.chatSessions = new Map();
    this.userProgress = new Map();
  }

  // PDF operations
  savePDF(pdfData) {
    const id = pdfData.id || Date.now().toString();
    this.pdfs.set(id, { ...pdfData, id, _id: id });
    return this.pdfs.get(id);
  }

  getPDFById(id) {
    return this.pdfs.get(id);
  }

  getAllPDFs() {
    return Array.from(this.pdfs.values());
  }

  deletePDF(id) {
    return this.pdfs.delete(id);
  }

  // Quiz operations
  saveQuizAttempt(attempt) {
    const id = attempt.id || Date.now().toString();
    this.quizAttempts.set(id, { ...attempt, id, _id: id });
    return this.quizAttempts.get(id);
  }

  getQuizAttempt(id) {
    return this.quizAttempts.get(id);
  }

  getAllQuizAttempts() {
    return Array.from(this.quizAttempts.values());
  }

  // Chat operations
  saveChatSession(session) {
    const id = session.id || Date.now().toString();
    this.chatSessions.set(id, { ...session, id, _id: id });
    return this.chatSessions.get(id);
  }

  getChatSession(id) {
    return this.chatSessions.get(id);
  }

  getAllChatSessions() {
    return Array.from(this.chatSessions.values());
  }
}

module.exports = new MemoryStorageService();
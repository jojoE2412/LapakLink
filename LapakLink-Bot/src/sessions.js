const userSessions = {};

function createSession() {
  return {
    step: 'SELECT_TYPE',
    photo_urls: [],
    video_url: null,
  };
}

module.exports = { userSessions, createSession };

const API_URL = (
  process.env.API_URL || "http://localhost:5000"
).replace(/\/$/, "");

export default API_URL;

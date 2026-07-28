import app from "./app.js";
import env from "./config/env.js";

app.listen(env.PORT, () => {
  console.log(`
=========================================
🚀 Personal AI Assistant Started
🌍 http://localhost:${env.PORT}
=========================================
`);
});

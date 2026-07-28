import app from "./app.js";
import env from "./config/env.js";
import connectDB from "./config/db.js";

const startServer = async () => {
  try {
    await connectDB();

    app.listen(env.PORT, () => {
      console.log(`
=====================================
🚀 Personal AI Assistant Started
🌍 http://localhost:${env.PORT}
=====================================
`);
    });
  } catch (error) {
    console.error("startServer error ===>", error);
  }
};

startServer();

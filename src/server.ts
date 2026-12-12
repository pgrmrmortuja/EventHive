import app from "./app";
import config from "./config/env";
import { ensureDB } from "./config/db";

const main = async () => {
  try {
    await ensureDB();
    app.listen(config.port, () => {
      console.log(`The Express server is running on the port ${config.port}`);
    });
  } catch (error) {
    console.log("Server could not start:", error);
    process.exit(1);
  }
};

main();
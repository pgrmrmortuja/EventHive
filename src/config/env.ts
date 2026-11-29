import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const requiredVariables = [
  "DATABASE_URL",
  "JWT_SECRET",
  "JWT_EXPIRES_IN",
  "PORT",
];

for (const name of requiredVariables) {
  if (!process.env[name]) {
    throw new Error(`${name} is missing in the .env file`);
  }
}

const config = {
  port: process.env.PORT as string,
  connection_string: process.env.DATABASE_URL as string,
  jwt_secret: process.env.JWT_SECRET as string,
  jwt_expires_in: process.env.JWT_EXPIRES_IN as string,
};

export default config;

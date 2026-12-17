import process from "node:process";

import { registerAs } from "@nestjs/config";
import { z } from "zod";

import { envString } from "./schema.helpers.js";

// Optional integration: absent is valid, empty is not.
export const observeConfigValidationSchema = z.object({
  OBSERVE_APP_KEY: envString().optional(),
  OBSERVE_APP_SECRET: envString().optional(),
});

export const observe = registerAs("observe", () => ({
  appKey: process.env.OBSERVE_APP_KEY,
  appSecret: process.env.OBSERVE_APP_SECRET,
}));
